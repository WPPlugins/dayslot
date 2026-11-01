/* global wp */
( function ( blocks, element, i18n ) {
	'use strict';
	var el = element.createElement;
	blocks.registerBlockType( 'dayslot/checkout-field', {
		apiVersion: 2,
		title: i18n.__( 'Delivery date & time', 'dayslot' ),
		icon: 'calendar-alt',
		category: 'woocommerce',
		supports: { html: false },
		edit: function () {
			return el(
				'div',
				{ className: 'dys-block-placeholder', style: { border: '1px dashed #999', borderRadius: '8px', padding: '16px', textAlign: 'center' } },
				el( 'strong', null, i18n.__( 'Delivery date & time', 'dayslot' ) ),
				el( 'p', { style: { margin: '6px 0 0', fontSize: '13px' } }, i18n.__( 'The delivery method, date and time picker appears here on the checkout page.', 'dayslot' ) )
			);
		},
		save: function () {
			return null;
		}
	} );
} )( wp.blocks, wp.element, wp.i18n );
