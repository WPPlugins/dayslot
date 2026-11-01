<?php
/**
 * "Add to calendar" for the customer: Google Calendar and an .ics file (Apple Calendar, Outlook) on the
 * thank-you page, the order page in My Account and the customer's e-mails.
 * The .ics file is served by the shop itself and needs the order key, like the thank-you page.
 */

defined( 'ABSPATH' ) || exit;

add_filter(
	'dayslot_default_settings',
	function ( $d ) {
		$d['add_to_calendar'] = 'yes';
		return $d;
	}
);

/**
 * The customer's event: array( dates, summary, location, description ), or null.
 */
function dayslot_customer_event( $order ) {
	$c = dayslot_order_choice( $order );
	if ( ! $c['date'] || ! dayslot_parse_date( $c['date'] ) ) {
		return null;
	}
	$shop = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
	if ( 'pickup' === $c['mode'] ) {
		/* translators: %s: shop name */
		$summary  = sprintf( __( 'Pickup: %s', 'dayslot' ), $shop );
		$location = dayslot_pickup_address( $c['location'] );
	} else {
		/* translators: %s: shop name */
		$summary  = sprintf( __( 'Delivery: %s', 'dayslot' ), $shop );
		$location = $order->has_shipping_address() ? implode( ', ', array_filter( array( $order->get_shipping_address_1(), $order->get_shipping_address_2(), $order->get_shipping_postcode() . ' ' . $order->get_shipping_city() ) ) ) : implode( ', ', array_filter( array( $order->get_billing_address_1(), $order->get_billing_postcode() . ' ' . $order->get_billing_city() ) ) );
	}
	$items = array();
	foreach ( $order->get_items() as $item ) {
		$items[] = $item->get_quantity() . ' × ' . $item->get_name();
	}
	/* translators: %s: order number */
	$desc = sprintf( __( 'Order #%s', 'dayslot' ), $order->get_order_number() ) . "\n" . implode( "\n", $items );
	return array(
		'times'       => dayslot_ical_times( $c['date'], $c['slot'], $c['variant'] ),
		'summary'     => $summary,
		'location'    => trim( (string) $location, ', ' ),
		'description' => $desc,
	);
}

/**
 * Google Calendar link: the customer's browser opens Google with the event filled in.
 */
function dayslot_google_calendar_url( $event ) {
	$dates = array();
	foreach ( $event['times'] as $line ) {
		$dates[] = substr( $line, strrpos( $line, ':' ) + 1 );
	}
	return add_query_arg(
		array_map(
			'rawurlencode',
			array_filter(
				array(
					'action'   => 'TEMPLATE',
					'text'     => $event['summary'],
					'dates'    => implode( '/', $dates ),
					'details'  => $event['description'],
					'location' => $event['location'],
				)
			)
		),
		'https://calendar.google.com/calendar/render'
	);
}

function dayslot_order_ics_url( $order ) {
	return add_query_arg(
		array(
			'dys-order-ics' => $order->get_id(),
			'key'           => $order->get_order_key(),
		),
		home_url( '/' )
	);
}

/**
 * The two links, or '' when the order has no date or the shop switched them off.
 */
function dayslot_add_to_calendar_html( $order, $email = false ) {
	if ( 'yes' !== dayslot_get_settings()['add_to_calendar'] || ! is_a( $order, 'WC_Order' ) || in_array( $order->get_status(), array( 'cancelled', 'failed', 'refunded' ), true ) ) {
		return '';
	}
	$event = dayslot_customer_event( $order );
	if ( ! $event ) {
		return '';
	}
	$link = $email ? 'display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid #d0d0d0;border-radius:6px;text-decoration:none' : 'margin-right:16px';
	return '<p class="dys-add-cal"><strong>' . esc_html__( 'Add to calendar:', 'dayslot' ) . '</strong> '
		. '<a style="' . esc_attr( $link ) . '" href="' . esc_url( dayslot_google_calendar_url( $event ) ) . '" target="_blank" rel="noopener">Google</a> '
		. '<a style="' . esc_attr( $link ) . '" href="' . esc_url( dayslot_order_ics_url( $order ) ) . '">' . esc_html__( 'Apple / Outlook (.ics)', 'dayslot' ) . '</a></p>';
}

// Thank-you page and the order page in My Account.
add_action(
	'woocommerce_order_details_after_order_table',
	function ( $order ) {
		echo wp_kses_post( dayslot_add_to_calendar_html( $order ) );
	},
	5
);

// Customer e-mails.
add_action(
	'woocommerce_email_order_meta',
	function ( $order, $sent_to_admin, $plain_text ) {
		if ( $sent_to_admin || $plain_text ) {
			return;
		}
		echo wp_kses_post( dayslot_add_to_calendar_html( $order, true ) );
	},
	20,
	3
);

// The .ics file for one order.
add_action(
	'init',
	function () {
		if ( ! isset( $_GET['dys-order-ics'], $_GET['key'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- the order key instead of a nonce (links in e-mails).
			return;
		}
		$order = wc_get_order( absint( $_GET['dys-order-ics'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- checked with the order key below.
		$key   = sanitize_text_field( wp_unslash( $_GET['key'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- compared with hash_equals().
		if ( ! $order || ! hash_equals( $order->get_order_key(), $key ) || 'yes' !== dayslot_get_settings()['add_to_calendar'] ) {
			status_header( 404 );
			exit;
		}
		$event = dayslot_customer_event( $order );
		if ( ! $event ) {
			status_header( 404 );
			exit;
		}
		$host  = wp_parse_url( home_url(), PHP_URL_HOST );
		$lines = array_merge(
			array(
				'BEGIN:VCALENDAR',
				'VERSION:2.0',
				'PRODID:-//Creonix//Dayslot//EN',
				'CALSCALE:GREGORIAN',
				'METHOD:PUBLISH',
				'BEGIN:VEVENT',
				'UID:order-' . $order->get_id() . '-customer@' . $host,
				'DTSTAMP:' . gmdate( 'Ymd\THis\Z' ),
			),
			$event['times'],
			array(
				'SUMMARY:' . dayslot_ical_text( $event['summary'] ),
				'LOCATION:' . dayslot_ical_text( $event['location'] ),
				'DESCRIPTION:' . dayslot_ical_text( $event['description'] ),
				'END:VEVENT',
				'END:VCALENDAR',
			)
		);
		if ( '' === $event['location'] ) {
			$lines = array_values( array_diff( $lines, array( 'LOCATION:' ) ) );
		}
		nocache_headers();
		header( 'Content-Type: text/calendar; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="delivery-' . $order->get_order_number() . '.ics"' );
		header( 'X-Robots-Tag: noindex' );
		foreach ( $lines as $line ) {
			echo dayslot_ical_fold( $line ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- iCal text, escaped by dayslot_ical_text().
		}
		exit;
	},
	20
);
