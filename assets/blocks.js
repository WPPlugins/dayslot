/* global wp */
/**
 * Puts the picker into the WooCommerce Checkout block, sends the choice to the Store API
 * (extension data "dayslot") and asks the cart to recalculate the shipping price.
 */
( function () {
	'use strict';

	var cfg = window.dayslotBlock || {};
	var state = Object.assign( { date: '', slot: '', variant: '', mode: 'delivery', location: '', fields: {} }, cfg.initial || {} );
	var box = null;
	var notice = null;
	var timer = null;
	var lastSent = '';

	function payload() {
		return {
			date: state.date || null,
			slot: state.slot || null,
			variant: state.variant || null,
			mode: state.mode,
			location: state.location || null,
			fields: JSON.stringify( state.fields || {} )
		};
	}

	function send() {
		var store = wp.data && wp.data.dispatch( 'wc/store/checkout' );
		if ( store && store.setExtensionData ) {
			store.setExtensionData( 'dayslot', payload() );
		}
		var api = window.wc && window.wc.blocksCheckout;
		var key = JSON.stringify( payload() );
		if ( ! api || ! api.extensionCartUpdate || key === lastSent ) {
			return;
		}
		clearTimeout( timer );
		timer = setTimeout( function () {
			lastSent = key;
			api.extensionCartUpdate( { namespace: 'dayslot', data: payload() } );
		}, 250 );
	}

	function showNotice() {
		if ( ! notice || ! wp.data ) {
			return;
		}
		var cart = wp.data.select( 'wc/store/cart' ).getCartData();
		var n = cart && cart.extensions && cart.extensions.dayslot ? cart.extensions.dayslot.notice : null;
		var text = n && n.text ? n.text : '';
		if ( notice.getAttribute( 'data-text' ) === text ) {
			return;
		}
		notice.setAttribute( 'data-text', text );
		notice.innerHTML = '';
		if ( text ) {
			var div = document.createElement( 'div' );
			div.className = 'dys-notice-box dys-notice-' + ( n.type || 'info' );
			div.textContent = text;
			notice.appendChild( div );
		}
	}

	function build() {
		var manual = document.querySelector( '#dayslot_field.dys-manual' );
		if ( manual ) {
			box = manual;
			notice = manual.querySelector( '.dys-notice' );
		} else {
			box = document.createElement( 'div' );
			box.className = 'dys-block-field wc-block-components-checkout-step';
			box.id = 'dys-block-field';
			box.innerHTML = '<div class="dys-picker-mount"></div><div class="dys-notice" aria-live="polite"></div>';
			notice = box.querySelector( '.dys-notice' );
		}
		window.DayslotPicker.mount( box.querySelector( '.dys-picker-mount' ), {
			date: state.date,
			slot: state.slot,
			variant: state.variant,
			mode: state.mode,
			location: state.location,
			fields: state.fields || {},
			onChange: function ( v ) {
				state = v;
				send();
			}
		} );
	}

	var anchors = {
		before_address: [ '.wp-block-woocommerce-checkout-shipping-address-block', '.wp-block-woocommerce-checkout-billing-address-block', '.wc-block-checkout__billing-fields' ],
		after_address: [ '.wp-block-woocommerce-checkout-shipping-address-block', '.wp-block-woocommerce-checkout-billing-address-block', '.wc-block-checkout__billing-fields' ],
		before_notes: [ '.wp-block-woocommerce-checkout-order-note-block', '.wc-block-checkout__order-notes' ],
		after_notes: [ '.wp-block-woocommerce-checkout-order-note-block', '.wc-block-checkout__order-notes' ]
	};

	function place() {
		if ( ! window.DayslotPicker ) {
			return;
		}
		if ( ! box ) {
			if ( ! document.querySelector( '.wp-block-woocommerce-checkout, .wc-block-checkout' ) ) {
				return;
			}
			build();
		}
		if ( box.classList.contains( 'dys-manual' ) || document.body.contains( box ) && box.getAttribute( 'data-placed' ) === cfg.placement ) {
			return;
		}
		var where = cfg.placement || 'after_address';
		var list = anchors[ where ] || anchors.after_address;
		var a = null;
		for ( var i = 0; i < list.length && ! a; i++ ) {
			a = document.querySelector( list[ i ] );
		}
		var after = where === 'after_address' || where === 'after_notes';
		if ( ! a ) {
			a = document.querySelector( '.wp-block-woocommerce-checkout-actions-block, .wc-block-checkout__actions' );
			after = false;
		}
		if ( ! a || ! a.parentNode ) {
			return;
		}
		a.parentNode.insertBefore( box, after ? a.nextSibling : a );
		box.setAttribute( 'data-placed', cfg.placement );
	}

	function start() {
		if ( ! document.querySelector( '.wp-block-woocommerce-checkout, .wc-block-checkout' ) ) {
			return; // Not a Checkout block (e.g. a FunnelKit form replaced it): picker.js handles the page.
		}
		place();
		send();
		var pending = false;
		new MutationObserver( function () {
			if ( pending ) {
				return;
			}
			pending = true;
			window.requestAnimationFrame( function () {
				pending = false;
				if ( box && ! document.body.contains( box ) ) {
					box.removeAttribute( 'data-placed' );
				}
				place();
			} );
		} ).observe( document.body, { childList: true, subtree: true } );
		if ( wp.data && wp.data.subscribe ) {
			wp.data.subscribe( showNotice );
		}
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
} )();
