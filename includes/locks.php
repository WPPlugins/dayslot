<?php
/**
 * One customer at a time for the places of a date: a lock around "is it free?" + "save the order", and a short hold
 * of the place while an order waits for its payment. Without them two orders sent in the same moment could both
 * take the last place.
 */

defined( 'ABSPATH' ) || exit;

define( 'DAYSLOT_HOLD_META', '_dayslot_hold' );

/**
 * Take a lock (a unique row in the options table: works with every database and cache). Waits for it up to $wait
 * seconds; a lock left by a broken request is taken over after 30 seconds. Released at the latest when the request ends.
 */
function dayslot_lock( $name, $wait = 10 ) {
	global $wpdb, $dayslot_locks;
	$key = 'dayslot_lock_' . md5( $name );
	if ( isset( $dayslot_locks[ $key ] ) ) {
		return true;
	}
	if ( null === $dayslot_locks ) {
		$dayslot_locks = array();
		register_shutdown_function( 'dayslot_unlock_all' );
	}
	$mine = time() . '|' . wp_generate_password( 12, false, false );
	$end  = microtime( true ) + $wait;
	// phpcs:disable WordPress.DB.DirectDatabaseQuery -- must not come from a cache.
	do {
		$got = $wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO %i (option_name, option_value, autoload) VALUES (%s, %s, 'no')", $wpdb->options, $key, $mine ) );
		if ( ! $got ) {
			$old = (string) $wpdb->get_var( $wpdb->prepare( 'SELECT option_value FROM %i WHERE option_name = %s', $wpdb->options, $key ) );
			if ( '' !== $old && (int) $old < time() - 30 ) {
				$got = $wpdb->query( $wpdb->prepare( 'UPDATE %i SET option_value = %s WHERE option_name = %s AND option_value = %s', $wpdb->options, $mine, $key, $old ) );
			}
		}
		if ( $got ) {
			$dayslot_locks[ $key ] = $mine;
			return true;
		}
		usleep( 100000 );
	} while ( microtime( true ) < $end );
	// phpcs:enable
	return false;
}

function dayslot_unlock( $name ) {
	dayslot_unlock_key( 'dayslot_lock_' . md5( $name ) );
}

function dayslot_unlock_key( $key ) {
	global $wpdb, $dayslot_locks;
	if ( isset( $dayslot_locks[ $key ] ) ) {
		$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE option_name = %s AND option_value = %s', $wpdb->options, $key, $dayslot_locks[ $key ] ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery -- our own lock row only.
		unset( $dayslot_locks[ $key ] );
	}
}

function dayslot_unlock_all() {
	global $dayslot_locks;
	foreach ( array_keys( (array) $dayslot_locks ) as $key ) {
		dayslot_unlock_key( $key );
	}
}

/**
 * Lock the places of a date and count them afresh. False = somebody else is booking right now.
 */
function dayslot_lock_date( $date ) {
	if ( ! dayslot_parse_date( $date ) ) {
		return true;
	}
	if ( ! dayslot_lock( 'date|' . $date ) ) {
		return false;
	}
	dayslot_flush_occupancy();
	return true;
}

function dayslot_busy_message() {
	return __( 'Many people are booking this day right now. Please try again in a moment.', 'dayslot' );
}

// --------------------------------------------------------------------------
// The place is held while the order waits for payment
// --------------------------------------------------------------------------

/**
 * Keep the place of an unpaid order (does not call save()). At least 2 minutes: until the payment step is done.
 */
function dayslot_hold_order( $order ) {
	if ( $order->get_meta( DAYSLOT_META ) ) {
		$order->update_meta_data( DAYSLOT_HOLD_META, time() + MINUTE_IN_SECONDS * max( 2, (int) dayslot_get_settings()['hold_minutes'] ) );
	}
}

/**
 * Does an order in this status, with this hold, still keep its place?
 */
function dayslot_hold_counts( $status, $hold ) {
	return in_array( $status, array( 'pending', 'checkout-draft' ), true ) && (int) $hold > time();
}

/**
 * Does this order take a place now?
 */
function dayslot_order_takes_place( $order ) {
	return in_array( $order->get_status(), (array) dayslot_get_settings()['statuses'], true ) || dayslot_hold_counts( $order->get_status(), $order->get_meta( DAYSLOT_HOLD_META ) );
}

/**
 * The unpaid order this customer is placing: their own held place is free for them.
 */
function dayslot_own_order_id() {
	if ( ( is_admin() && ! wp_doing_ajax() ) || ! function_exists( 'WC' ) || ! WC()->session || ! method_exists( WC()->session, 'get' ) ) {
		return 0;
	}
	$id = absint( WC()->session->get( 'order_awaiting_payment' ) );
	$id = $id ? $id : absint( WC()->session->get( 'store_api_draft_order' ) );
	if ( ! $id ) {
		return 0;
	}
	// Loaded once per request: only an order that really keeps a place matters.
	static $known = array();
	if ( ! isset( $known[ $id ] ) ) {
		$order        = wc_get_order( $id );
		$known[ $id ] = $order && dayslot_hold_counts( $order->get_status(), $order->get_meta( DAYSLOT_HOLD_META ) );
	}
	return $known[ $id ] ? $id : 0;
}

// Classic checkout: the order is saved with its hold, then the next customer may go on.
add_action( 'woocommerce_checkout_create_order', 'dayslot_hold_order', 20 );
add_action( 'woocommerce_checkout_order_created', 'dayslot_unlock_all', 1 );

// Checkout block.
add_action(
	'woocommerce_store_api_checkout_order_processed',
	function ( $order ) {
		if ( $order->get_meta( DAYSLOT_META ) ) {
			dayslot_hold_order( $order );
			$order->save();
		}
		dayslot_unlock_all();
	},
	1
);

// Paying an older order ("Pay" in My Account or in an e-mail): the place may be gone by now.
add_action(
	'woocommerce_before_pay_action',
	function ( $order ) {
		$choice = dayslot_order_choice( $order );
		if ( ! dayslot_parse_date( $choice['date'] ) || dayslot_order_takes_place( $order ) ) {
			return;
		}
		$ctx = dayslot_ctx_for_choice( $choice, dayslot_order_products( $order ), $order->get_id() );
		if ( ! dayslot_lock_date( $choice['date'] ) ) {
			wc_add_notice( dayslot_busy_message(), 'error' );
			return;
		}
		$limit = dayslot_day_limit( $choice['date'], $ctx );
		$full  = $limit > 0 && dayslot_occupancy( $choice['date'], $ctx )['total'] >= $limit;
		if ( ! $full && $choice['slot'] ) {
			dayslot_worth_order( $order );
			$found = dayslot_find_option( $choice['date'], $choice['slot'], $choice['variant'], $ctx );
			dayslot_worth_order( null );
			$full = $found && ! $found[1]['available'];
		}
		if ( $full ) {
			wc_add_notice( dayslot_get_settings()['slot_full_message'], 'error' );
		} else {
			dayslot_hold_order( $order );
			$order->save();
		}
		dayslot_unlock_all();
	}
);
