<?php
/**
 * Dayslot's e-mails: each one is a template (subject, heading, plain text with {placeholders}, blocks such as
 * delivery details, products, prices, "Add to calendar", contact). The free version sends them in the
 * WooCommerce look with the default texts; Pro adds the E-mails tab (own texts and blocks, six designs) and its
 * own e-mails (filter "dayslot_emails").
 */

defined( 'ABSPATH' ) || exit;

/**
 * The e-mails: id => array( title, to, subject, heading, text, blocks[, more] ). Defaults; the shop's own versions
 * are in dayslot_settings['emails'][ id ].
 */
function dayslot_emails() {
	return apply_filters(
		'dayslot_emails',
		array(
			'date_change' => array(
				'title'   => __( 'New delivery date (when you change it)', 'dayslot' ),
				'to'      => 'customer',
				/* translators: {shop}, {order}: placeholders, keep them */
				'subject' => __( '[{shop}] New delivery date for order #{order}', 'dayslot' ),
				'heading' => __( 'Your delivery date has changed', 'dayslot' ),
				'text'    => __(
					'Hi {name},

the delivery date for your order #{order} has been changed:

{details}

If this doesn\'t suit you, just reply to this email.',
					'dayslot'
				),
				'blocks'  => array( 'details', 'calendar', 'contact' ),
				'when'    => __( 'Right away, when you change the date or time of an order and choose to e-mail the customer.', 'dayslot' ),
			),
		)
	);
}

/**
 * Blocks an e-mail can show: id => label.
 */
function dayslot_email_blocks() {
	return array(
		'details'  => __( 'Delivery details (date, time, address)', 'dayslot' ),
		'products' => __( 'Products with photos', 'dayslot' ),
		'prices'   => __( 'Prices and total', 'dayslot' ),
		'calendar' => __( '"Add to calendar" links', 'dayslot' ),
		'contact'  => __( 'Shop contact in the footer', 'dayslot' ),
	);
}

/**
 * One e-mail with the shop's changes: array( subject, heading, text, blocks ).
 */
function dayslot_email_template( $id ) {
	$all = dayslot_emails();
	if ( ! isset( $all[ $id ] ) ) {
		return null;
	}
	// The shop's own texts and blocks (set on the Pro E-mails tab).
	$own = (array) dayslot_get_settings()['emails'];
	$own = isset( $own[ $id ] ) && is_array( $own[ $id ] ) ? $own[ $id ] : array();
	$out = array();
	foreach ( array( 'subject', 'heading', 'text' ) as $key ) {
		$out[ $key ] = isset( $own[ $key ] ) && '' !== trim( (string) $own[ $key ] ) ? (string) $own[ $key ] : $all[ $id ][ $key ];
	}
	$out['blocks'] = isset( $own['blocks'] ) && is_array( $own['blocks'] ) ? $own['blocks'] : ( isset( $all[ $id ]['blocks'] ) ? $all[ $id ]['blocks'] : array() );
	return $out;
}

/**
 * Colours for the plain (WooCommerce) look.
 */
function dayslot_email_palette() {
	return array(
		'id'     => 'woo',
		'text'   => '#1f2430',
		'muted'  => '#5b6270',
		'accent' => get_option( 'woocommerce_email_base_color', '#242e42' ),
		'on'     => '#ffffff',
		'box'    => '#f6f7f9',
		'line'   => '#e6e8eb',
		'btnr'   => 8,
	);
}

/**
 * The look of the e-mails: the WooCommerce one; Pro adds its own designs (filter "dayslot_email_look").
 */
function dayslot_email_look( $style = null, $color = null ) {
	return (array) apply_filters( 'dayslot_email_look', array( 'id' => 'woo' ), $style, $color );
}

/**
 * The delivery rows of an order as a table.
 */
function dayslot_email_details( $order, $t = null ) {
	$t     = $t ? $t : dayslot_email_look();
	$muted = isset( $t['muted'] ) ? $t['muted'] : '#636363';
	$box   = isset( $t['box'] ) ? $t['box'] : '#f6f7f9';
	$line  = isset( $t['line'] ) ? $t['line'] : '#e5e5e5';
	$rows  = dayslot_order_summary_rows( $order );
	unset( $rows['dayslot_price'] );
	if ( ! $rows ) {
		return '';
	}
	$html = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;background:' . esc_attr( $box ) . ';border:1px solid ' . esc_attr( $line ) . ';border-radius:8px;margin:0 0 18px">';
	$last = count( $rows ) - 1;
	$i    = 0;
	foreach ( $rows as $row ) {
		$sep   = $i++ < $last ? 'border-bottom:1px solid ' . $line . ';' : '';
		$html .= '<tr><td style="padding:9px 14px;' . esc_attr( $sep ) . 'color:' . esc_attr( $muted ) . ';font-size:14px;width:38%;vertical-align:top;text-align:left">' . esc_html( $row['label'] ) . '</td><td style="padding:9px 14px;' . esc_attr( $sep ) . 'font-weight:bold;vertical-align:top;text-align:left">' . esc_html( $row['value'] ) . '</td></tr>';
	}
	return $html . '</table>';
}

/**
 * Products (with photos) and, optionally, the prices.
 */
function dayslot_email_products( $order, $t, $prices ) {
	$html = '<p style="margin:0 0 6px;text-align:left;font-size:12px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:' . esc_attr( $t['muted'] ) . '">' . esc_html__( 'Your order', 'dayslot' ) . '</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px">';
	$args = array( 'currency' => $order->get_currency() );
	foreach ( $order->get_items() as $item ) {
		$product = $item->get_product();
		$img     = $product && $product->get_image_id() ? wp_get_attachment_image_url( $product->get_image_id(), 'thumbnail' ) : '';
		$pic     = $img ? '<img src="' . esc_url( $img ) . '" width="52" height="52" alt="" style="display:block;width:52px;height:52px;object-fit:cover;border-radius:8px">' : '<div style="width:52px;height:52px;border-radius:8px;background:' . esc_attr( $t['box'] ) . ';border:1px solid ' . esc_attr( $t['line'] ) . '"></div>';
		$price   = $prices ? '<td style="padding:7px 0;text-align:right;font-weight:bold;white-space:nowrap">' . wp_kses_post( wc_price( $order->get_line_total( $item, true ), $args ) ) . '</td>' : '';
		$html   .= '<tr><td width="64" style="padding:7px 12px 7px 0">' . $pic . '</td><td style="padding:7px 0;text-align:left"><strong>' . esc_html( $item->get_name() ) . '</strong><br><span style="font-size:13px;color:' . esc_attr( $t['muted'] ) . '">× ' . esc_html( $item->get_quantity() ) . '</span></td>' . $price . '</tr>';
	}
	$html .= '</table>';
	if ( $prices ) {
		$html .= dayslot_email_prices( $order, $t );
	}
	return $html;
}

function dayslot_email_prices( $order, $t ) {
	$args  = array( 'currency' => $order->get_currency() );
	$html  = '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;border-top:1px solid ' . esc_attr( $t['line'] ) . '">';
	$html .= '<tr><td style="padding:10px 0 4px;text-align:left;color:' . esc_attr( $t['muted'] ) . ';font-size:14px">' . esc_html( $order->get_shipping_method() ? $order->get_shipping_method() : __( 'Delivery', 'dayslot' ) ) . '</td><td style="padding:10px 0 4px;text-align:right;color:' . esc_attr( $t['muted'] ) . ';font-size:14px">' . wp_kses_post( wc_price( (float) $order->get_shipping_total() + (float) $order->get_shipping_tax(), $args ) ) . '</td></tr>';
	$html .= '<tr><td style="padding:4px 0;text-align:left;font-weight:bold;font-size:16px">' . esc_html__( 'Total', 'dayslot' ) . '</td><td style="padding:4px 0;text-align:right;font-weight:bold;font-size:16px">' . wp_kses_post( wc_price( $order->get_total(), $args ) ) . '</td></tr>';
	return $html . '</table>';
}

/**
 * A button for e-mails (in the shop's look).
 */
function dayslot_email_button( $url, $label, $t = null ) {
	$t = $t ? $t : dayslot_email_look();
	if ( 'woo' === $t['id'] ) {
		$t = dayslot_email_palette();
	}
	$outline = 'minimal' === ( isset( $t['id'] ) ? $t['id'] : '' );
	$style   = 'display:inline-block;padding:13px 26px;border-radius:' . (int) $t['btnr'] . 'px;text-decoration:none;font-weight:bold;'
		. ( $outline ? 'border:1.5px solid ' . $t['accent'] . ';color:' . $t['accent'] . ';background:transparent' : 'background:' . $t['accent'] . ';color:' . $t['on'] );
	return '<a href="' . esc_url( $url ) . '" style="' . esc_attr( $style ) . '">' . esc_html( $label ) . '</a>';
}

/**
 * Placeholder values for an order.
 */
function dayslot_email_values( $order ) {
	$values = array( '{shop}' => wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ) );
	if ( $order ) {
		$c      = dayslot_order_choice( $order );
		$values = array_merge(
			$values,
			array(
				'{name}'  => $order->get_billing_first_name(),
				'{order}' => $order->get_order_number(),
				'{when}'  => $c['date'] ? dayslot_format_date( $c['date'] ) . ( $c['slot'] ? ', ' . dayslot_format_slot( $c['slot'] ) : '' ) : '',
				'{place}' => 'pickup' === $c['mode'] && function_exists( 'dayslot_pickup_address' ) ? dayslot_pickup_address( $c['location'] ) : '',
			)
		);
	}
	return $values;
}

/**
 * Build an e-mail: array( subject, heading, body, html ). body = the content only (text + blocks);
 * html = the whole e-mail in the chosen look ('' for the WooCommerce look). $html_values = placeholders filled
 * with ready HTML (e.g. {button}); $plain = more text placeholders.
 */
function dayslot_email_compose( $id, $order = null, $plain = array(), $html_values = array(), $look = null ) {
	$tpl = dayslot_email_template( $id );
	if ( ! $tpl ) {
		return null;
	}
	$t      = $look ? $look : dayslot_email_look();
	$woo    = 'woo' === $t['id'];
	$values = array_merge( dayslot_email_values( $order ), $plain );
	$blocks = array_flip( (array) $tpl['blocks'] );
	$body   = esc_html( strtr( $tpl['text'], $values ) );

	// The delivery details go where the text says {details}, else under the text.
	$details = $order && isset( $blocks['details'] ) ? dayslot_email_details( $order, $woo ? null : $t ) : '';
	if ( false !== strpos( $body, '{details}' ) ) {
		$body    = str_replace( '{details}', "\n\n" . $details . "\n\n", $body );
		$details = '';
	}
	// Ready-made HTML (buttons) goes in as its own paragraph; a button the text lost is added at the end.
	foreach ( $html_values as $key => $value ) {
		if ( false === strpos( $body, esc_html( $key ) ) ) {
			$body .= "\n\n" . esc_html( $key );
		}
		$body = str_replace( esc_html( $key ), "\n\n" . $value . "\n\n", $body );
	}
	$body = preg_replace( "/\n{3,}/", "\n\n", trim( $body ) );
	$out  = wpautop( $body );
	if ( ! $woo ) {
		$out = str_replace( '<p>', '<p style="margin:0 0 14px">', $out );
	}
	$out .= $details;

	if ( $order && isset( $blocks['products'] ) ) {
		$out .= dayslot_email_products( $order, $woo ? dayslot_email_palette() : $t, isset( $blocks['prices'] ) );
	} elseif ( $order && isset( $blocks['prices'] ) ) {
		$out .= dayslot_email_prices( $order, $woo ? dayslot_email_palette() : $t );
	}
	if ( $order && isset( $blocks['calendar'] ) && function_exists( 'dayslot_customer_event' ) && 'yes' === dayslot_get_settings()['add_to_calendar'] ) {
		$event = dayslot_customer_event( $order );
		if ( $event ) {
			$link = 'font-weight:bold;color:' . ( $woo ? '#242e42' : $t['accent'] );
			if ( ! $woo && in_array( $t['id'], array( 'soft', 'elegant', 'festive' ), true ) ) {
				$link = 'font-weight:bold;color:' . ( isset( $t['brand'] ) ? $t['brand'] : $t['text'] );
			}
			$out .= '<p style="margin:0 0 14px;font-size:14px">' . esc_html__( 'Add to calendar:', 'dayslot' ) . ' <a href="' . esc_url( dayslot_google_calendar_url( $event ) ) . '" style="' . esc_attr( $link ) . '">Google</a> · <a href="' . esc_url( dayslot_order_ics_url( $order ) ) . '" style="' . esc_attr( $link ) . '">Apple / Outlook</a></p>';
		}
	}

	$subject = wp_strip_all_tags( strtr( $tpl['subject'], $values ) );
	$heading = wp_strip_all_tags( strtr( $tpl['heading'], $values ) );
	return array(
		'subject' => $subject,
		'heading' => $heading,
		'body'    => $out,
		'html'    => $woo || ! function_exists( 'dayslot_pro_email_wrap' ) ? '' : dayslot_pro_email_wrap( $t, $heading, $out, $order, isset( $blocks['contact'] ) ),
	);
}

/**
 * Is this e-mail switched on? On by default; an e-mail with a module switch (e.g. reminders) also needs that on.
 */
function dayslot_email_enabled( $id ) {
	$all = dayslot_emails();
	$s   = dayslot_get_settings();
	$own = (array) $s['emails'];
	$on  = isset( $all[ $id ] ) && ! ( isset( $own[ $id ]['off'] ) && 'yes' === $own[ $id ]['off'] );
	if ( $on && ! empty( $all[ $id ]['switch'] ) ) {
		$on = isset( $s[ $all[ $id ]['switch'] ] ) && 'yes' === $s[ $all[ $id ]['switch'] ];
	}
	return (bool) apply_filters( 'dayslot_email_enabled', $on, $id );
}

/**
 * Switch an e-mail on or off (from the Dayslot E-mails tab or WooCommerce → Settings → Emails).
 * Settings changes to save: array( 'emails' => …, '<switch>' => yes|no ).
 */
function dayslot_email_switch_changes( $id, $on, $settings ) {
	$all    = dayslot_emails();
	$emails = isset( $settings['emails'] ) ? (array) $settings['emails'] : array();
	if ( $on ) {
		unset( $emails[ $id ]['off'] );
	} else {
		$emails[ $id ]['off'] = 'yes';
	}
	if ( empty( $emails[ $id ] ) ) {
		unset( $emails[ $id ] );
	}
	$changes = array( 'emails' => $emails );
	$switch  = isset( $all[ $id ]['switch'] ) ? $all[ $id ]['switch'] : '';
	if ( $switch ) {
		// The module switch (e.g. reminders) is on while any of its e-mails is on (delivery and pickup reminders).
		$any = false;
		foreach ( $all as $other => $mail ) {
			if ( isset( $mail['switch'] ) && $mail['switch'] === $switch && empty( $emails[ $other ]['off'] ) ) {
				$any = true;
			}
		}
		$changes[ $switch ] = $any ? 'yes' : 'no';
	}
	return $changes;
}

function dayslot_email_set_enabled( $id, $on ) {
	dayslot_update_settings( dayslot_email_switch_changes( $id, $on, dayslot_get_settings() ) );
}

/**
 * When an e-mail is sent, as settings: key => array( label, min, max ). Empty for e-mails sent right away.
 */
function dayslot_email_timing( $id ) {
	$all = dayslot_emails();
	return isset( $all[ $id ]['timing'] ) ? (array) $all[ $id ]['timing'] : array();
}

// WooCommerce → Settings → Emails: every Dayslot e-mail that is switched on.
add_filter(
	'woocommerce_email_classes',
	function ( $classes ) {
		require_once DAYSLOT_DIR . 'includes/class-dayslot-wc-email.php';
		foreach ( dayslot_emails() as $id => $mail ) {
			if ( dayslot_email_enabled( $id ) ) {
				$class                             = class_exists( 'Dayslot_Email_' . $id ) ? 'Dayslot_Email_' . $id : 'Dayslot_WC_Email';
				$classes[ 'Dayslot_Email_' . $id ] = new $class( $id, $mail );
			}
		}
		return $classes;
	}
);

/**
 * The WooCommerce e-mail of a Dayslot e-mail, or null (switched off, or WooCommerce mail not ready).
 */
function dayslot_wc_email( $id ) {
	if ( ! function_exists( 'WC' ) || ! class_exists( 'WC_Email' ) ) {
		return null;
	}
	$emails = WC()->mailer()->get_emails();
	return isset( $emails[ 'Dayslot_Email_' . $id ] ) ? $emails[ 'Dayslot_Email_' . $id ] : null;
}

/**
 * Compose and send. Returns true when WooCommerce sent it.
 */
function dayslot_email_send( $id, $to, $order = null, $plain = array(), $html = array() ) {
	if ( ! dayslot_email_enabled( $id ) ) {
		return false;
	}
	// Sent as a WooCommerce e-mail (its sender, headers, recipients and mail logs).
	$wc = dayslot_wc_email( $id );
	if ( $wc ) {
		return $wc->dayslot_send( $to, $order, $plain, $html );
	}
	$mail = dayslot_email_compose( $id, $order, $plain, $html );
	if ( ! $mail || ! $to || ! function_exists( 'WC' ) ) {
		return false;
	}
	$mailer = WC()->mailer();
	$body   = $mail['html'] ? $mail['html'] : $mailer->wrap_message( $mail['heading'], $mail['body'] );
	return (bool) $mailer->send( $to, $mail['subject'], $body );
}

add_filter(
	'dayslot_default_settings',
	function ( $d ) {
		$d['emails'] = array();
		return $d;
	}
);
