/* global jQuery */
( function ( $ ) {
	'use strict';

	var cfg = window.dayslotSettings || {};

	$( function () {
		// Working days: ticked = open, store the unticked ones as closed.
		$( '.dys-open-day' ).on( 'change', function () {
			var $box = $( '#dys-closed-days' ).empty();
			$( '.dys-open-day' ).each( function () {
				if ( ! this.checked ) {
					$( '<input type="hidden" name="dayslot_settings[closed_weekdays][]">' ).val( this.value ).appendTo( $box );
				}
			} );
		} );

		// Generic helpers.
		$( document ).on( 'click', '.dys-copy', function () {
			var $b = $( this );
			var el = document.getElementById( $b.data( 'target' ) );
			if ( el && navigator.clipboard ) {
				navigator.clipboard.writeText( el.value || el.textContent ).then( function () {
					$b.text( ( cfg.i18n || {} ).copied || '✓' );
				} );
			}
		} );
		$( document ).on( 'click', '.dys-confirm', function ( e ) {
			if ( ! window.confirm( $( this ).data( 'confirm' ) ) ) {
				e.preventDefault();
			}
		} );

		// Tables with add / remove / drag rows (price table, Pro tables).
		var counter = 1000;
		$( '[data-dys-rows]' ).add( '#dys-variants' ).each( function () {
			var $table = $( this );
			var $body = $table.find( 'tbody' );
			if ( $.fn.sortable ) {
				$body.sortable( { handle: '.dys-handle', axis: 'y' } );
			}
			$body.on( 'click', '.dys-remove-row', function () {
				$( this ).closest( 'tr' ).remove();
			} );
		} );
		$( document ).on( 'click', '[data-dys-add]', function () {
			var tpl = $( '#' + $( this ).attr( 'data-dys-add' ) ).html() || '';
			var $row = $( tpl.replace( /__i__/g, counter++ ) );
			var $to = $( $( this ).attr( 'data-dys-to' ) );
			( $to.find( 'tbody' ).length ? $to.find( 'tbody' ) : $to ).append( $row );
			syncType( $row );
			$row.find( 'input,select' ).first().trigger( 'focus' );
		} );
		$( '#dys-add-variant' ).attr( { 'data-dys-add': 'dys-variant-template', 'data-dys-to': '#dys-variants' } );

		function syncType( $row ) {
			var type = $row.find( '.dys-variant-type' ).val();
			var mode = type === 'interval' ? 'interval' : 'step';
			$row.attr( 'data-type', type );
			$row.find( '.dys-every-label' ).text( $row.find( '.dys-every-label' ).data( mode ) );
			$row.find( '.dys-every-hint' ).text( $row.find( '.dys-every-hint' ).data( mode ) );
			$row.find( '.dys-limit-label' ).text( $row.find( '.dys-limit-label' ).data( type ) );
			$row.find( '.dys-type-help' ).text( $row.find( '.dys-type-help' ).data( type ) );
		}
		// Delivery kinds are blocks (not table rows): drag, ↑ ↓, add, remove.
		var $variants = $( '#dys-variants' );
		if ( $variants.length && $.fn.sortable ) {
			$variants.sortable( { handle: '.dys-handle', items: '> .dys-variant-card' } );
		}
		$( document ).on( 'click', '.dys-move-up, .dys-move-down', function () {
			var $item = $( this ).closest( '.dys-variant-card, tr' );
			if ( $( this ).hasClass( 'dys-move-up' ) ) {
				$item.prev().before( $item );
			} else {
				$item.next().after( $item );
			}
			$( this ).trigger( 'focus' );
		} );
		$( document ).on( 'click', '.dys-variant-card .dys-remove-row', function () {
			$( this ).closest( '.dys-variant-card' ).remove();
		} );
		$( document ).on( 'input', '.dys-vlabel', function () {
			$( this ).closest( '.dys-variant-card' ).find( '.dys-vtitle' ).text( this.value );
		} );
		$( document ).on( 'change', '.dys-variant-type', function () {
			syncType( $( this ).closest( 'tr' ) );
		} );
		$( '.dys-variant-row' ).each( function () {
			syncType( $( this ) );
		} );

		// Colour pickers and Square / Rounded / Pill buttons (Appearance and Checkout design tabs).
		$( document ).on( 'click', '.dys-shape', function () {
			$( '#' + $( this ).data( 'for' ) ).val( $( this ).data( 'value' ) ).trigger( 'change' );
		} );
		$( '.dys-color-pick' ).on( 'input', function () {
			$( '#' + $( this ).data( 'for' ) ).val( this.value ).trigger( 'change' );
		} );

		/* ---------- appearance preview ---------- */

		var mount = document.getElementById( 'dys-preview-mount' );
		if ( ! mount || ! window.DayslotPicker ) {
			return;
		}
		var varMap = { primary: '--dys-primary', on_primary: '--dys-on-primary', bg: '--dys-bg', text: '--dys-text', border: '--dys-border', busy: '--dys-busy', fee: '--dys-fee', radius: '--dys-radius', radius_btn: '--dys-radius-btn', radius_day: '--dys-radius-day', radius_card: '--dys-radius-card', radius_input: '--dys-radius-input', font_size: '--dys-font-size', gap: '--dys-gap' };

		function values() {
			var v = {};
			$( '.dys-style' ).each( function () {
				var $i = $( this );
				if ( $i.is( ':radio' ) && ! $i.is( ':checked' ) ) {
					return;
				}
				v[ $i.data( 'key' ) ] = $i.val();
			} );
			return v;
		}

		function draw() {
			var v = values();
			var d = window.dayslotData;
			d.modeStyle = v.mode_style || 'switch';
			d.timeStyle = v.time_style || 'list';
			d.dateStyle = v.date_style || 'calendar';
			var el = document.createElement( 'div' );
			mount.innerHTML = '';
			mount.appendChild( el );
			Object.keys( varMap ).forEach( function ( k ) {
				if ( v[ k ] ) {
					el.style.setProperty( varMap[ k ], /^\d+$/.test( v[ k ] ) ? v[ k ] + 'px' : v[ k ] );
				}
			} );
			var api = window.DayslotPicker.mount( el, { demo: d.demo, date: d.previewDate } );
			el.setAttribute( 'style', el.getAttribute( 'style' ) || '' );
			return api;
		}

		$( document ).on( 'input change', '.dys-style', function () {
			var $i = $( this );
			if ( $i.attr( 'type' ) === 'text' && /^#[0-9a-f]{6}$/i.test( $i.val() ) ) {
				$( '.dys-color-pick[data-for="' + $i.attr( 'id' ) + '"]' ).val( $i.val() );
			}
			draw();
		} );
		$( '.dys-preset' ).on( 'click', function () {
			var id = $( this ).data( 'preset' );
			var p = id ? ( cfg.presets || {} )[ id ] : cfg.defaults;
			if ( ! p ) {
				return;
			}
			$( '.dys-style' ).each( function () {
				var $i = $( this );
				var k = $i.data( 'key' );
				var val = k === 'preset' ? id : ( p[ k ] !== undefined ? String( p[ k ] ) : ( cfg.defaults[ k ] || '' ) );
				if ( $i.is( ':radio' ) ) {
					$i.prop( 'checked', $i.val() === val );
				} else {
					$i.val( val );
					if ( $i.attr( 'type' ) === 'text' ) {
						$( '.dys-color-pick[data-for="' + $i.attr( 'id' ) + '"]' ).val( val || '#000000' );
					}
				}
			} );
			draw();
		} );
		$( '.dys-preview-size' ).on( 'click', function () {
			$( '.dys-preview' ).toggleClass( 'is-phone', $( this ).data( 'size' ) === 'phone' );
		} );
		draw();
	} );
} )( jQuery );
