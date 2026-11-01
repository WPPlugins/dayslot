<?php
/**
 * Free version: the Pro features are shown where they belong, as tabs with a small "★ Pro" badge, what they do
 * and a link to the free trial / the upgrade. No banners and no notices anywhere else (admin only).
 */

defined( 'ABSPATH' ) || exit;

/**
 * Freemius trial / upgrade page ('' while Freemius is not there).
 */
function dayslot_upsell_link( $what = 'upgrade' ) {
	if ( ! function_exists( 'dayslot_fs' ) ) {
		return '';
	}
	return 'trial' === $what ? dayslot_fs()->get_trial_url() : dayslot_fs()->get_upgrade_url();
}

/**
 * The small "★ Pro" badge.
 */
function dayslot_upsell_badge() {
	return '<span class="dys-pro-badge">★ Pro</span>';
}

/**
 * "Try Pro free for 14 days" + "Upgrade" buttons.
 */
function dayslot_upsell_buttons() {
	$trial   = dayslot_upsell_link( 'trial' );
	$upgrade = dayslot_upsell_link( 'upgrade' );
	if ( ! $trial && ! $upgrade ) {
		return '';
	}
	$html = '<p class="dys-pro-actions">';
	if ( $trial ) {
		$html .= '<a class="button button-primary" href="' . esc_url( $trial ) . '">' . esc_html__( 'Try Pro free for 14 days', 'dayslot' ) . '</a> ';
	}
	if ( $upgrade ) {
		$html .= '<a class="button" href="' . esc_url( $upgrade ) . '">' . esc_html__( 'See Pro plans', 'dayslot' ) . '</a>';
	}
	$html .= '</p><p class="description">' . esc_html__( 'No card needed for the trial. When a license ends, Pro keeps working; only updates stop.', 'dayslot' ) . '</p>';
	return $html;
}

/**
 * The Pro tabs: title and what they do.
 */
function dayslot_upsell_tabs() {
	return array(
		'special'         => array( __( 'Special dates', 'dayslot' ), array( __( 'Days like Valentine\'s Day or Mother\'s Day: an extra delivery price and your own limit of deliveries.', 'dayslot' ), __( 'Marked in the checkout calendar and in your calendar; can repeat every year.', 'dayslot' ) ) ),
		'emails'          => array( __( 'E-mails', 'dayslot' ), array( __( 'Six beautiful designs for every e-mail Dayslot sends, with your colour, logo and footer.', 'dayslot' ), __( 'Change the subject, heading and text of every e-mail and choose what it shows: delivery details, products with photos, prices, "Add to calendar", contact. Preview and test e-mail.', 'dayslot' ) ) ),
		'after'           => array( __( 'After the order', 'dayslot' ), array( __( 'Orders marked as completed by themselves after the delivery time.', 'dayslot' ), __( '"Your order is ready" e-mail with one click, and a review request a day after delivery.', 'dayslot' ) ) ),
		'express'         => array( __( 'Express', 'dayslot' ), array( __( '"As soon as possible" delivery today, within the hours you choose and at its own price.', 'dayslot' ), __( 'Extra prices for same-day and next-day delivery.', 'dayslot' ) ) ),
		'zones'           => array( __( 'Delivery zone', 'dayslot' ), array( __( 'Delivery zones for any city: city border from the map, your own drawn zone or a radius around the shop.', 'dayslot' ), __( 'Outside the zone the road distance is added: km × your price per km. Too far → "please contact us".', 'dayslot' ), __( 'Delivery cost calculator for phone orders, with the route on a map.', 'dayslot' ) ) ),
		'rules'           => array( __( 'Rules', 'dayslot' ), array( __( 'Order cut-off times (e.g. same-day delivery only until 12:00).', 'dayslot' ), __( 'Extra preparation days for chosen product categories.', 'dayslot' ) ) ),
		'fields'          => array( __( 'Extra fields', 'dayslot' ), array( __( 'Your own checkout fields: text, list, checkbox, phone, time, photo upload.', 'dayslot' ), __( 'Required or optional, shown for delivery or pickup, for chosen categories, with an extra price.', 'dayslot' ) ) ),
		'checkout_design' => array( __( 'Checkout design', 'dayslot' ), array( __( 'The whole checkout in the same design as the delivery box: fields, summary, payment and the order button.', 'dayslot' ), __( 'A ready one-click checkout page.', 'dayslot' ) ) ),
		'customers'       => array( __( 'Customers', 'dayslot' ), array( __( 'Customers change the delivery date themselves in My Account (once, until the time you set).', 'dayslot' ), __( 'Reminder e-mails before the delivery and a daily plan for you.', 'dayslot' ) ) ),
		'account_design'  => array( __( 'My Account', 'dayslot' ), array( __( 'My Account in the same design: next delivery at the top, orders as cards, "Order again", login by e-mail link.', 'dayslot' ) ) ),
		'widget'          => array( __( 'Calendar widget', 'dayslot' ), array( __( 'Show free days on product pages or any page with a shortcode.', 'dayslot' ) ) ),
		'quote'           => array( __( 'Price calculator', 'dayslot' ), array( __( 'A delivery price calculator for customers on any page: they type the address and pick a day, and see the price of every delivery option.', 'dayslot' ), __( 'The same prices as at checkout: zone, km outside it, Sunday and holiday prices, free delivery.', 'dayslot' ) ) ),
	);
}

add_filter(
	'dayslot_settings_tabs',
	function ( $tabs ) {
		if ( dayslot_is_pro() ) {
			return $tabs;
		}
		foreach ( dayslot_upsell_tabs() as $id => $info ) {
			if ( ! isset( $tabs[ $id ] ) ) {
				$tabs[ $id ] = array(
					'title'     => $info[0],
					'keys'      => array(),
					'locked'    => true,
					'no_submit' => true,
					'render'    => function () use ( $info ) {
						dayslot_render_upsell_tab( $info );
					},
				);
			}
		}
		return $tabs;
	},
	100
);

/**
 * A locked Pro tab: what it does and how to get it.
 */
function dayslot_render_upsell_tab( $info ) {
	?>
	<div class="dys-pro-box">
		<h2><?php echo esc_html( $info[0] ); ?> <?php echo wp_kses_post( dayslot_upsell_badge() ); ?></h2>
		<ul>
			<?php foreach ( $info[1] as $line ) : ?>
				<li><?php echo esc_html( $line ); ?></li>
			<?php endforeach; ?>
		</ul>
		<?php echo wp_kses_post( dayslot_upsell_buttons() ); ?>
	</div>
	<?php
}

// Delivery tab: the flexible free delivery rules are a Pro feature.
add_action(
	'dayslot_free_delivery_rows',
	function () {
		if ( dayslot_is_pro() ) {
			return;
		}
		?>
		<tr class="dys-pro-row">
			<th scope="row"><?php esc_html_e( 'Free delivery rules', 'dayslot' ); ?> <?php echo wp_kses_post( dayslot_upsell_badge() ); ?></th>
			<td>
				<ul style="margin:0;list-style:disc;padding-left:18px">
					<li><?php esc_html_e( 'Its own amount for each kind of delivery, e.g. 2-hour window free from 300, night never free.', 'dayslot' ); ?></li>
					<li><?php esc_html_e( 'No free delivery on Sundays or holidays, if you want.', 'dayslot' ); ?></li>
					<li><?php esc_html_e( 'Extra charges (distance, special dates, urgent delivery) can stay paid.', 'dayslot' ); ?></li>
					<li><?php esc_html_e( 'Minimum order for delivery (e.g. delivery only from 100), with its own amount for each kind of delivery.', 'dayslot' ); ?></li>
					<li><?php esc_html_e( 'Delivery price by order value, e.g. from 150 the 2-hour window costs 70.', 'dayslot' ); ?></li>
				</ul>
				<?php echo wp_kses_post( dayslot_upsell_buttons() ); ?>
			</td>
		</tr>
		<?php
	}
);
