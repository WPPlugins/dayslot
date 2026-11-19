<?php
/**
 * Asking for a review on WordPress.org (admin only).
 *
 * The notice shows only to shop managers who already use the plugin: after 5 orders with a delivery date or pickup,
 * or after 14 days with at least one. It shows on the Dashboard, the order list and the Dayslot pages,
 * never in the setup wizard. "Maybe later" hides it for 30 days, "I already did" and "Leave a review" for good.
 *
 * @package Dayslot
 */

defined( 'ABSPATH' ) || exit;

define( 'DAYSLOT_REVIEW_URL', 'https://wordpress.org/support/plugin/dayslot/reviews/#new-post' );

/**
 * When this site started using Dayslot (set on the first admin page after this version).
 */
function dayslot_review_since() {
	$since = (int) get_option( 'dayslot_since', 0 );
	if ( ! $since ) {
		$since = time();
		add_option( 'dayslot_since', $since, '', false );
	}
	return $since;
}

/**
 * Orders with a delivery date or pickup (cached for 12 hours, admin only).
 */
function dayslot_review_order_count() {
	$count = get_transient( 'dayslot_review_count' );
	if ( false !== $count ) {
		return (int) $count;
	}
	global $wpdb;
	$hpos = class_exists( \Automattic\WooCommerce\Utilities\OrderUtil::class ) && \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled();
	if ( $hpos ) {
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- one count, cached above.
		$count = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(DISTINCT order_id) FROM {$wpdb->prefix}wc_orders_meta WHERE meta_key = %s AND meta_value <> ''", DAYSLOT_META ) );
	} else {
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- one count, cached above.
		$count = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(DISTINCT post_id) FROM {$wpdb->postmeta} WHERE meta_key = %s AND meta_value <> ''", DAYSLOT_META ) );
	}
	set_transient( 'dayslot_review_count', $count, 12 * HOUR_IN_SECONDS );
	return $count;
}

/**
 * Should this user see the notice now?
 */
function dayslot_review_due() {
	if ( ! current_user_can( 'manage_woocommerce' ) || is_network_admin() ) {
		return false;
	}
	$state = (string) get_user_meta( get_current_user_id(), 'dayslot_review', true );
	if ( 'done' === $state || ( is_numeric( $state ) && (int) $state > time() ) ) {
		return false;
	}
	$days  = ( time() - dayslot_review_since() ) / DAY_IN_SECONDS;
	$count = dayslot_review_order_count();
	return (bool) apply_filters( 'dayslot_review_due', $count >= 5 || ( $days >= 14 && $count >= 1 ), $count, $days );
}

/**
 * Pages where the notice may show: Dashboard, orders, Dayslot pages (not the wizard).
 */
function dayslot_review_screen() {
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $screen ) {
		return false;
	}
	$id = (string) $screen->id;
	if ( false !== strpos( $id, 'dayslot-wizard' ) ) {
		return false;
	}
	return 'dashboard' === $id || 'edit-shop_order' === $id || 'woocommerce_page_wc-orders' === $id || false !== strpos( $id, 'dayslot' );
}

add_action(
	'admin_notices',
	function () {
		if ( ! dayslot_review_screen() || ! dayslot_review_due() ) {
			return;
		}
		$link  = function ( $do ) {
			return wp_nonce_url( admin_url( 'admin-post.php?action=dayslot_review&do=' . $do ), 'dayslot_review' );
		};
		$count = dayslot_review_order_count();
		?>
		<div class="notice notice-info dys-review">
			<p><strong><?php esc_html_e( 'Enjoying Dayslot?', 'dayslot' ); ?></strong>
			<?php
			if ( $count ) {
				/* translators: %s: number of orders */
				echo ' ' . esc_html( sprintf( __( 'Orders with a delivery date or pickup so far: %s.', 'dayslot' ), number_format_i18n( $count ) ) );
			}
			?>
			</p>
			<p><?php esc_html_e( 'If it helps your shop, a short review on WordPress.org would mean a lot to us — it helps other shops find the plugin. Thank you!', 'dayslot' ); ?></p>
			<p>
				<a class="button button-primary" href="<?php echo esc_url( $link( 'rate' ) ); ?>" target="_blank" rel="noopener"><?php esc_html_e( 'Leave a review ★★★★★', 'dayslot' ); ?></a>
				<a class="button" href="<?php echo esc_url( $link( 'later' ) ); ?>"><?php esc_html_e( 'Maybe later', 'dayslot' ); ?></a>
				<a class="button-link" href="<?php echo esc_url( $link( 'done' ) ); ?>"><?php esc_html_e( 'I already did', 'dayslot' ); ?></a>
			</p>
		</div>
		<?php
	}
);

add_action(
	'admin_post_dayslot_review',
	function () {
		check_admin_referer( 'dayslot_review' );
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'dayslot' ) );
		}
		$do = isset( $_GET['do'] ) ? sanitize_key( wp_unslash( $_GET['do'] ) ) : '';
		update_user_meta( get_current_user_id(), 'dayslot_review', 'later' === $do ? (string) ( time() + 30 * DAY_IN_SECONDS ) : 'done' );
		if ( 'rate' === $do ) {
			// phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- the review page on WordPress.org.
			wp_redirect( DAYSLOT_REVIEW_URL );
			exit;
		}
		wp_safe_redirect( wp_get_referer() ? wp_get_referer() : admin_url() );
		exit;
	}
);

// A thank-you line at the bottom of the Dayslot pages.
add_filter(
	'admin_footer_text',
	function ( $text ) {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || false === strpos( (string) $screen->id, 'dayslot' ) ) {
			return $text;
		}
		return sprintf(
			/* translators: %s: link "★★★★★" to the review page */
			esc_html__( 'Enjoying Dayslot? Please rate it %s on WordPress.org. Thank you!', 'dayslot' ),
			'<a href="' . esc_url( DAYSLOT_REVIEW_URL ) . '" target="_blank" rel="noopener">★★★★★</a>'
		);
	}
);
