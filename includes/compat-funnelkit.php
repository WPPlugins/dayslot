<?php
/**
 * FunnelKit (Funnel Builder) checkout.
 *
 * FunnelKit draws its own form, but runs WooCommerce's billing/shipping form hooks, so the picker
 * appears there automatically. It can also be placed exactly: in FunnelKit's form editor the
 * "Delivery date & time" field is listed among the advanced fields; when it is used, the automatic
 * insertion is switched off.
 */

defined( 'ABSPATH' ) || exit;

/**
 * The FunnelKit checkout being shown (0 when none).
 */
function dayslot_funnelkit_id() {
	return class_exists( 'WFACP_Common' ) && method_exists( 'WFACP_Common', 'get_id' ) ? absint( WFACP_Common::get_id() ) : 0;
}

/**
 * Has the shop put our field into this FunnelKit form?
 */
function dayslot_funnelkit_has_field() {
	$id = dayslot_funnelkit_id();
	if ( ! $id || ! method_exists( 'WFACP_Common', 'get_page_layout' ) ) {
		return false;
	}
	$layout = WFACP_Common::get_page_layout( $id );
	$json   = isset( $layout['fieldsets'] ) ? (string) wp_json_encode( $layout['fieldsets'] ) : '';
	// "edc_delivery": the field's old id (Event Date Calendar).
	return false !== strpos( $json, '"id":"dayslot_delivery"' ) || false !== strpos( $json, '"id":"edc_delivery"' );
}

add_filter(
	'wfacp_advanced_fields',
	function ( $fields ) {
		$fields['dayslot_delivery'] = array(
			'type'       => 'wfacp_html',
			'class'      => array( 'wfacp-col-full', 'wfacp-form-control-wrapper', 'dayslot_delivery' ),
			'id'         => 'dayslot_delivery',
			'field_type' => 'advanced',
			'label'      => __( 'Delivery date & time', 'dayslot' ),
		);
		return $fields;
	},
	20
);

// Our field is drawn by us, not by FunnelKit.
add_filter( 'wfacp_html_fields_dayslot_delivery', '__return_false' );
add_filter( 'wfacp_html_fields_edc_delivery', '__return_false' );

add_action(
	'process_wfacp_html',
	function ( $field, $key ) {
		if ( in_array( $key, array( 'dayslot_delivery', 'edc_delivery' ), true ) && dayslot_cart_needs_date() ) {
			dayslot_render_box( true );
		}
	},
	10,
	2
);

add_filter(
	'dayslot_manual_placement',
	function ( $manual ) {
		return $manual || dayslot_funnelkit_has_field();
	}
);

/**
 * FunnelKit forms often have only a shipping address section; in the normal checkout that
 * section can be hidden, so this hook is used on FunnelKit pages only.
 */
add_action(
	'woocommerce_after_checkout_shipping_form',
	function () {
		if ( dayslot_funnelkit_id() ) {
			dayslot_auto_box( 'after_address' );
		}
	}
);
