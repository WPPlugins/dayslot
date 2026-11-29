/**
 * Delivery method → date → time picker. No libraries.
 *
 * DayslotPicker.mount( element, {
 *   date, slot, variant, mode, location, fields   initial values
 *   lockMode      hide the method step (My Account)
 *   displayOnly   calendar only, no selection (availability widget)
 *   demo          admin preview: fake time options, no requests
 *   onChange( state )
 * } )
 *
 * Add-ons extend it with DayslotPicker.extend( { init( api ), render( step, el, api ) } ).
 */
( function () {
	'use strict';

	var extensions = [];

	function pad( n ) {
		return ( n < 10 ? '0' : '' ) + n;
	}
	function ymd( d ) {
		return d.getFullYear() + '-' + pad( d.getMonth() + 1 ) + '-' + pad( d.getDate() );
	}
	function parse( s ) {
		var p = String( s || '' ).split( '-' );
		return p.length === 3 ? new Date( +p[ 0 ], +p[ 1 ] - 1, +p[ 2 ] ) : null;
	}
	function addDays( d, n ) {
		var x = new Date( d.getTime() );
		x.setDate( x.getDate() + n );
		return x;
	}
	function h( tag, attrs, kids ) {
		var el = document.createElement( tag );
		Object.keys( attrs || {} ).forEach( function ( k ) {
			var v = attrs[ k ];
			if ( v === null || v === undefined || v === false ) {
				return;
			}
			if ( k === 'text' ) {
				el.textContent = v;
			} else if ( k === 'class' ) {
				el.className = v;
			} else if ( k.indexOf( 'on' ) === 0 ) {
				el.addEventListener( k.slice( 2 ), v );
			} else {
				el.setAttribute( k, v === true ? '' : v );
			}
		} );
		( kids || [] ).forEach( function ( c ) {
			if ( c ) {
				el.appendChild( typeof c === 'string' ? document.createTextNode( c ) : c );
			}
		} );
		return el;
	}
	function get( url, params ) {
		var q = Object.keys( params ).map( function ( k ) {
			return encodeURIComponent( k ) + '=' + encodeURIComponent( params[ k ] );
		} ).join( '&' );
		return fetch( url + ( url.indexOf( '?' ) > -1 ? '&' : '?' ) + q, { credentials: 'same-origin' } ).then( function ( r ) {
			return r.json();
		} );
	}

	function mount( root, opts ) {
		var d = window.dayslotData || {};
		var t = d.i18n || {};
		opts = opts || {};
		if ( ! root ) {
			return null;
		}
		var modes = ( d.modes || [ { id: 'delivery', label: '' } ] ).filter( function ( m ) {
			return ! opts.lockMode || m.id === opts.mode;
		} );
		if ( ! modes.length ) {
			modes = [ { id: opts.mode || 'delivery', label: '' } ];
		}
		var state = {
			mode: opts.mode && modes.some( function ( m ) {
				return m.id === opts.mode;
			} ) ? opts.mode : modes[ 0 ].id,
			location: opts.location || '',
			date: opts.date || '',
			slot: opts.slot || '',
			variant: opts.variant || '',
			fields: opts.fields || {}
		};
		var api;
		var seq = 0;
		var groups = [];
		var view;
		var dom = {};

		root.innerHTML = '';
		// A short line above the steps (e.g. Pro: why only pickup is offered).
		if ( d.info && ! opts.displayOnly ) {
			root.appendChild( h( 'p', { class: 'dys-info', role: 'note', text: d.info } ) );
		}
		root.className += ' dys-picker dys-mode-' + ( d.modeStyle || 'switch' ) + ' dys-time-' + ( d.timeStyle || 'list' ) + ' dys-date-' + ( d.dateStyle || 'calendar' );

		/* ---------- availability ---------- */

		function pool() {
			if ( state.mode === 'pickup' ) {
				return 'pickup:' + state.location;
			}
			return d.branches && state.location ? 'delivery:' + state.location : 'delivery';
		}
		function today() {
			return parse( d.today ) || new Date();
		}
		function minDate() {
			var m = d.minDays || {};
			return addDays( today(), m[ pool() ] !== undefined ? m[ pool() ] : ( m.delivery || 0 ) );
		}
		function maxDate() {
			return addDays( today(), d.maxDays || 365 );
		}
		function blocked( key ) {
			var p = d.pools || {};
			return ( p[ pool() ] || p.delivery || [] ).indexOf( key ) !== -1;
		}
		function selectable( date ) {
			return date >= minDate() && date <= maxDate() && ! blocked( ymd( date ) );
		}
		function costsMore( date ) {
			var f = d.feeDays || {};
			if ( state.mode !== 'delivery' ) {
				return false;
			}
			if ( f.holiday && ( d.holidays || [] ).indexOf( ymd( date ) ) !== -1 ) {
				return true;
			}
			if ( ( d.specialDays || {} )[ ymd( date ) ] ) {
				return true;
			}
			return !! f.sunday && date.getDay() === 0;
		}
		function firstFree() {
			for ( var day = minDate(), i = 0; i < 800 && day <= maxDate(); i++, day = addDays( day, 1 ) ) {
				if ( selectable( day ) ) {
					return ymd( day );
				}
			}
			return '';
		}

		/* ---------- output ---------- */

		function emit() {
			root.classList.toggle( 'dys-has-date', !! state.date );
			if ( typeof opts.onChange === 'function' ) {
				opts.onChange( api.get() );
			}
		}

		/* ---------- steps ---------- */

		var stepNo = 0;
		// Numbers of the visible steps (a hidden step leaves no gap).
		function renumber() {
			var no = 0;
			root.querySelectorAll( '.dys-step' ).forEach( function ( sec ) {
				if ( ! sec.hidden ) {
					sec.querySelector( '.dys-step-no' ).textContent = String( ++no );
				}
			} );
		}
		function step( name, title ) {
			stepNo++;
			var body = h( 'div', { class: 'dys-step-body' } );
			var sec = h( 'section', { class: 'dys-step dys-step-' + name, 'aria-label': title }, [
				h( 'h3', { class: 'dys-step-title' }, [ h( 'span', { class: 'dys-step-no', 'aria-hidden': 'true', text: String( stepNo ) } ), title ] ),
				body
			] );
			var after = h( 'div', { class: 'dys-after dys-after-' + name } );
			root.appendChild( sec );
			root.appendChild( after );
			renumber();
			return { sec: sec, body: body, after: after, title: sec.querySelector( '.dys-step-title' ) };
		}

		/* Step 0 (Pro branches): the point first, then delivery or pickup */
		if ( d.branches && ( d.pickupPoints || [] ).length > 1 && ! opts.displayOnly ) {
			dom.branch = step( 'point', t.pickPoint );
		}

		/* Step 1: delivery method */
		if ( modes.length > 1 && ! opts.displayOnly ) {
			dom.mode = step( 'method', ( d.labels || {} ).method || '' );
			var group = h( 'div', { class: 'dys-modes', role: 'radiogroup', 'aria-label': ( d.labels || {} ).method || '' } );
			modes.forEach( function ( m ) {
				var b = h( 'button', {
					type: 'button',
					class: 'dys-mode-btn',
					role: 'radio',
					'data-mode': m.id,
					onclick: function () {
						if ( state.mode !== m.id ) {
							state.mode = m.id;
							state.slot = '';
							state.variant = '';
							view = null;
							syncModes();
							drawCalendar();
							emit();
							loadTimes();
						}
					},
					onkeydown: function ( e ) {
						if ( e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp' ) {
							e.preventDefault();
							var btns = group.querySelectorAll( '.dys-mode-btn' );
							var i = Array.prototype.indexOf.call( btns, b ) + ( e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1 );
							var next = btns[ ( i + btns.length ) % btns.length ];
							next.focus();
							next.click();
						}
					}
				}, [
					h( 'span', { class: 'dys-mode-icon dys-icon-' + m.id, 'aria-hidden': 'true' } ),
					h( 'span', { class: 'dys-mode-text' }, [ h( 'span', { class: 'dys-mode-label', text: m.label } ), m.note ? h( 'span', { class: 'dys-mode-note', text: m.note } ) : null ] )
				] );
				group.appendChild( b );
			} );
			dom.mode.body.appendChild( group );
		}
		/* Branches: only what the chosen point offers; another way is chosen by itself when needed. */
		function fitPointModes() {
			if ( ! dom.branch || ! points.length ) {
				return;
			}
			var list = sortedPoints();
			var cur = list.filter( function ( p ) {
				return p.id === state.location;
			} )[ 0 ];
			if ( ! cur ) {
				cur = list[ 0 ];
				state.location = cur.id;
			}
			var allowed = modes.filter( function ( m ) {
				return ! cur.modes || cur.modes.indexOf( m.id ) !== -1;
			} );
			if ( dom.mode ) {
				dom.mode.body.querySelectorAll( '.dys-mode-btn' ).forEach( function ( b ) {
					b.hidden = ! allowed.some( function ( m ) {
						return m.id === b.getAttribute( 'data-mode' );
					} );
				} );
			}
			if ( allowed.length && ! allowed.some( function ( m ) {
				return m.id === state.mode;
			} ) ) {
				state.mode = allowed[ 0 ].id;
				state.slot = '';
				state.variant = '';
			}
		}
		function syncModes() {
			fitPointModes();
			if ( dom.mode ) {
				dom.mode.body.querySelectorAll( '.dys-mode-btn' ).forEach( function ( b ) {
					var on = b.getAttribute( 'data-mode' ) === state.mode;
					b.classList.toggle( 'is-active', on );
					b.setAttribute( 'aria-checked', on ? 'true' : 'false' );
					b.tabIndex = on ? 0 : -1;
				} );
			}
			root.setAttribute( 'data-mode', state.mode );
			drawPoints();
			var labels = d.labels || {};
			var ml = ( d.modeLabels || {} )[ state.mode ] || {};
			if ( dom.date && dom.date.title ) {
				dom.date.title.lastChild.textContent = ml.date || labels.date || '';
			}
			if ( dom.time ) {
				dom.time.title.lastChild.textContent = ml.time || labels.time || '';
				// No time step for this way (free pickup): hide it.
				dom.time.sec.hidden = noTime();
			}
			renumber();
			extensions.forEach( function ( x ) {
				if ( x.modeChanged ) {
					x.modeChanged( api );
				}
			} );
		}

		/* Step 2: date */
		dom.date = opts.displayOnly ? { body: root, after: h( 'div' ) } : step( 'date', ( d.labels || {} ).date || '' );
		dom.cal = h( 'div', { class: 'dys-cal' } );
		dom.date.body.appendChild( dom.cal );

		function dayLabel( date ) {
			var dm = ( d.dateMonths || [] )[ date.getMonth() ];
			return ( d.dayNames || [] )[ date.getDay() ] + ', ' + ( dm ? dm.replace( '%d', date.getDate() ) : date.getDate() + ' ' + ( d.monthNames || [] )[ date.getMonth() ] ) + ' ' + date.getFullYear();
		}

		function drawCalendar( focusKey ) {
			if ( ! opts.displayOnly && state.date && ! selectable( parse( state.date ) || new Date( 0 ) ) ) {
				state.date = '';
				state.slot = '';
				state.variant = '';
			}
			if ( ! opts.displayOnly && ! state.date && d.autoSelect ) {
				state.date = firstFree();
			}
			// Drop-down list of the free dates instead of the month grid.
			if ( d.dateStyle === 'select' && ! opts.displayOnly ) {
				var list = h( 'select', { class: 'dys-select dys-date-list', name: 'dayslot_ui_date', 'aria-label': ( d.labels || {} ).date || '', onchange: function () {
					pickDate( list.value );
				} }, [ h( 'option', { value: '', text: t.pickDay } ) ] );
				for ( var day = minDate(), count = 0; count < 120 && day <= maxDate(); day = addDays( day, 1 ) ) {
					if ( selectable( day ) ) {
						var dk = ymd( day );
						var sp = ( d.specialDays || {} )[ dk ];
						count++;
						list.appendChild( h( 'option', { value: dk, selected: dk === state.date, text: dayLabel( day ) + ( sp ? ' · ' + sp : '' ) + ( costsMore( day ) ? ' · ' + t.higher : '' ) } ) );
					}
				}
				dom.cal.innerHTML = '';
				dom.cal.appendChild( list );
				return;
			}
			if ( ! view ) {
				// The month of the chosen date, else of the first free one (not a month with no free day left).
				var picked = parse( state.date );
				var base = ( picked && selectable( picked ) ? picked : parse( firstFree() ) ) || minDate();
				view = new Date( base.getFullYear(), base.getMonth(), 1 );
			}
			var min = minDate();
			var max = maxDate();
			var first = new Date( view.getFullYear(), view.getMonth(), 1 );
			var canPrev = first > new Date( min.getFullYear(), min.getMonth(), 1 );
			var canNext = new Date( view.getFullYear(), view.getMonth() + 1, 1 ) <= max;

			var head = h( 'div', { class: 'dys-cal-head' }, [
				h( 'button', { type: 'button', class: 'dys-cal-nav dys-prev', 'aria-label': t.prev, disabled: ! canPrev, onclick: function () {
					view = new Date( view.getFullYear(), view.getMonth() - 1, 1 );
					drawCalendar();
				} }, [ '‹' ] ),
				h( 'div', { class: 'dys-cal-month', 'aria-live': 'polite', text: ( d.monthNames || [] )[ view.getMonth() ] + ' ' + view.getFullYear() } ),
				h( 'button', { type: 'button', class: 'dys-cal-nav dys-next', 'aria-label': t.next, disabled: ! canNext, onclick: function () {
					view = new Date( view.getFullYear(), view.getMonth() + 1, 1 );
					drawCalendar();
				} }, [ '›' ] )
			] );

			var grid = h( 'div', { class: 'dys-cal-grid', role: 'group', 'aria-label': ( d.monthNames || [] )[ view.getMonth() ] + ' ' + view.getFullYear() } );
			var fd = d.firstDay || 0;
			for ( var i = 0; i < 7; i++ ) {
				var wd = ( fd + i ) % 7;
				// Each day button already says its weekday, so the header row is only visual.
				grid.appendChild( h( 'div', { class: 'dys-cal-wd', 'aria-hidden': 'true', text: ( d.dayShort || [] )[ wd ] } ) );
			}
			var lead = ( first.getDay() - fd + 7 ) % 7;
			for ( i = 0; i < lead; i++ ) {
				grid.appendChild( h( 'span', { class: 'dys-cal-empty', 'aria-hidden': 'true' } ) );
			}
			var days = new Date( view.getFullYear(), view.getMonth() + 1, 0 ).getDate();
			var tabbable = null;
			for ( var n = 1; n <= days; n++ ) {
				var date = new Date( view.getFullYear(), view.getMonth(), n );
				var key = ymd( date );
				var ok = selectable( date );
				var more = ok && costsMore( date );
				var sel = key === state.date;
				var special = ( d.specialDays || {} )[ key ];
				var label = dayLabel( date ) + ( special ? ', ' + special : '' ) + ( sel ? ', ' + t.selected : '' ) + ( ok ? '' : ', ' + t.unavail ) + ( more ? ', ' + t.higher : '' );
				var b = h( 'button', {
					type: 'button',
					class: 'dys-day' + ( ok ? '' : ' is-off' ) + ( sel ? ' is-selected' : '' ) + ( more ? ' is-fee' : '' ) + ( key === d.today ? ' is-today' : '' ) + ( ! ok && date >= min && date <= max ? ' is-full' : '' ),
					'data-date': key,
					'aria-label': label,
					'aria-pressed': opts.displayOnly ? null : ( sel ? 'true' : 'false' ),
					'aria-disabled': ok ? null : 'true',
					tabindex: '-1',
					title: special ? special + ( more ? ' · ' + t.higher : '' ) : ( more ? t.higher : null )
				}, [ String( n ) ] );
				if ( ok && ( sel || ( ! tabbable && ! state.date ) ) ) {
					tabbable = b;
				}
				grid.appendChild( b );
			}
			( tabbable || grid.querySelector( '.dys-day:not(.is-off)' ) || grid.querySelector( '.dys-day' ) ).tabIndex = 0;

			dom.cal.innerHTML = '';
			dom.cal.appendChild( head );
			dom.cal.appendChild( grid );
			if ( focusKey ) {
				var f = grid.querySelector( '[data-date="' + focusKey + '"]' );
				if ( f ) {
					f.tabIndex = 0;
					f.focus();
				}
			}
		}

		dom.cal.addEventListener( 'click', function ( e ) {
			var b = e.target.closest( '.dys-day' );
			if ( ! b || opts.displayOnly || b.classList.contains( 'is-off' ) ) {
				return;
			}
			pickDate( b.getAttribute( 'data-date' ) );
		} );
		function pickDate( key ) {
			if ( key !== state.date ) {
				state.date = key;
				state.slot = '';
				state.variant = '';
				drawCalendar( key );
				emit();
				loadTimes();
			}
		}
		dom.cal.addEventListener( 'keydown', function ( e ) {
			var b = e.target.closest( '.dys-day' );
			var moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
			if ( ! b || ! ( e.key in moves ) ) {
				return;
			}
			e.preventDefault();
			var target = addDays( parse( b.getAttribute( 'data-date' ) ), moves[ e.key ] );
			if ( target < new Date( minDate().getFullYear(), minDate().getMonth(), 1 ) || target > maxDate() ) {
				return;
			}
			if ( target.getMonth() !== view.getMonth() || target.getFullYear() !== view.getFullYear() ) {
				view = new Date( target.getFullYear(), target.getMonth(), 1 );
			}
			drawCalendar( ymd( target ) );
		} );

		/* Pickup points (Pro): the customer chooses where, the nearest first */
		var points = d.pickupPoints || [];
		var near = d.near || null;
		if ( points.length && ! opts.displayOnly ) {
			dom.points = h( 'div', { class: 'dys-points-wrap' } );
			if ( dom.branch ) {
				dom.branch.body.appendChild( dom.points );
			} else if ( dom.mode ) {
				dom.mode.after.appendChild( dom.points );
			} else {
				dom.date.body.insertBefore( dom.points, dom.cal );
			}
		}
		/* Where to collect: when no button says it (pickup only, or the switch look) and there are no points to choose from */
		var place = modes.filter( function ( m ) {
			return m.id === 'pickup' && m.place;
		} )[ 0 ];
		if ( place && points.length < 2 && ! opts.displayOnly && ( ! dom.mode || ( d.modeStyle || 'switch' ) === 'switch' ) ) {
			dom.place = h( 'p', { class: 'dys-place' }, [ h( 'span', { class: 'dys-place-icon dys-icon-pickup', 'aria-hidden': 'true' } ), h( 'span', { text: place.place } ) ] );
			if ( dom.mode ) {
				dom.mode.after.appendChild( dom.place );
			} else {
				dom.date.body.insertBefore( dom.place, dom.date.body.firstChild );
			}
		}
		function km( p ) {
			if ( ! near || p.lat === null || p.lng === null ) {
				return -1;
			}
			var r = Math.PI / 180;
			var a = Math.sin( ( p.lat - near[ 0 ] ) * r / 2 );
			var b = Math.sin( ( p.lng - near[ 1 ] ) * r / 2 );
			return 12742 * Math.asin( Math.sqrt( a * a + Math.cos( near[ 0 ] * r ) * Math.cos( p.lat * r ) * b * b ) );
		}
		function sortedPoints() {
			return near ? points.slice().sort( function ( a, b ) {
				var x = km( a );
				var y = km( b );
				return ( x < 0 ? 1e9 : x ) - ( y < 0 ? 1e9 : y );
			} ) : points;
		}
		function drawPoints() {
			if ( dom.place ) {
				dom.place.hidden = state.mode !== 'pickup';
			}
			if ( ! dom.points ) {
				return;
			}
			dom.points.hidden = ! dom.branch && state.mode !== 'pickup';
			if ( dom.points.hidden ) {
				return;
			}
			var list = sortedPoints();
			if ( ! list.some( function ( p ) {
				return p.id === state.location;
			} ) ) {
				state.location = list[ 0 ].id;
			}
			// One point: nothing to choose.
			if ( list.length < 2 ) {
				dom.points.hidden = true;
				return;
			}
			var group = h( 'div', { class: 'dys-points', role: 'radiogroup', 'aria-label': t.pickPoint } );
			list.forEach( function ( p ) {
				var on = p.id === state.location;
				var dist = km( p );
				group.appendChild( h( 'button', {
					type: 'button',
					class: 'dys-point' + ( on ? ' is-active' : '' ),
					role: 'radio',
					'aria-checked': on ? 'true' : 'false',
					'data-point': p.id,
					onclick: function () {
						if ( state.location !== p.id ) {
							state.location = p.id;
							state.slot = '';
							state.variant = '';
							view = null;
							syncModes();
							drawCalendar();
							emit();
							loadTimes();
						}
					}
				}, [
					h( 'span', { class: 'dys-point-name', text: p.name } ),
					p.address ? h( 'span', { class: 'dys-point-addr', text: p.address } ) : null,
					p.hours && ( ! dom.branch || modes.some( function ( m ) {
						return m.id === 'pickup';
					} ) ) ? h( 'span', { class: 'dys-point-addr dys-point-hours', text: ( dom.branch ? t.pickupShort + ': ' : '' ) + p.hours } ) : null,
					dom.branch && p.deliv ? h( 'span', { class: 'dys-point-addr dys-point-hours', text: t.deliveryShort + ': ' + p.deliv } ) : null,
					dist >= 0 ? h( 'span', { class: 'dys-point-km', text: ( dist < 10 ? dist.toFixed( 1 ) : Math.round( dist ) ) + ' km' } ) : null
				] ) );
			} );
			dom.points.innerHTML = '';
			if ( ! dom.branch ) {
				dom.points.appendChild( h( 'p', { class: 'dys-points-title', text: t.pickPoint } ) );
			}
			dom.points.appendChild( group );
			if ( ! near && points.length > 1 && navigator.geolocation && points.some( function ( p ) {
				return p.lat !== null;
			} ) ) {
				dom.points.appendChild( h( 'button', { type: 'button', class: 'dys-link dys-near-me', onclick: function () {
					navigator.geolocation.getCurrentPosition( function ( pos ) {
						near = [ pos.coords.latitude, pos.coords.longitude ];
						drawPoints();
					} );
				} }, [ t.nearMe ] ) );
			}
		}

		/* Step 3: time (can be switched off in Settings → Features) */
		if ( ! opts.displayOnly && d.times !== false ) {
			dom.time = step( 'time', ( d.labels || {} ).time || '' );
			dom.times = h( 'div', { class: 'dys-times', 'aria-live': 'polite' } );
			dom.time.body.appendChild( dom.times );
		}

		function message( text ) {
			dom.times.innerHTML = '';
			dom.times.appendChild( h( 'p', { class: 'dys-times-msg', text: text } ) );
		}

		function choose( variant, key ) {
			state.variant = variant;
			state.slot = key;
			drawTimes();
			emit();
		}

		function optionText( o ) {
			var s = o.label;
			if ( ! o.available ) {
				s += ' (' + t.full + ')';
			} else if ( o.left === 1 ) {
				s += ' (' + t.left.replace( '%d', o.left ) + ')';
			}
			return s;
		}

		// Booked times as text ranges: "10:00 – 11:45, 18:00 – 20:00".
		function busyText( g ) {
			var runs = [];
			var cur = null;
			g.options.forEach( function ( o ) {
				if ( o.available ) {
					cur = null;
				} else if ( cur ) {
					cur.to = o;
				} else {
					cur = { from: o, to: o };
					runs.push( cur );
				}
			} );
			return runs.map( function ( r ) {
				if ( r.from === r.to ) {
					return r.from.label;
				}
				var first = r.from.label.split( ' – ' )[ 0 ];
				var last = r.to.label.split( ' – ' );
				return first + ' – ' + last[ last.length - 1 ];
			} ).join( ', ' );
		}

		function isFree( g ) {
			return g.options.some( function ( o ) {
				return o.available;
			} );
		}

		/**
		 * Step 3 in two parts: first the kind of delivery (window, exact time, night…),
		 * then the times of that kind only — one choice, never two at once.
		 */
		function drawTimes() {
			dom.times.innerHTML = '';
			var style = d.timeStyle || 'list';
			var g = groups.filter( function ( x ) {
				return x.variant === state.variant;
			} )[ 0 ];
			if ( ! g && groups.length === 1 && isFree( groups[ 0 ] ) ) {
				g = groups[ 0 ];
				state.variant = g.variant;
			}

			if ( groups.length > 1 ) {
				var typesId = 'dys-types-' + seq;
				dom.times.appendChild( h( 'p', { class: 'dys-sub', id: typesId, text: t.pickType } ) );
				var types = h( 'div', { class: 'dys-types', role: 'radiogroup', 'aria-labelledby': typesId } );
				groups.forEach( function ( x ) {
					var on = x === g;
					var free = isFree( x );
					types.appendChild( h( 'button', {
						type: 'button',
						class: 'dys-type-btn dys-kind-' + x.type + ( on ? ' is-active' : '' ) + ( free ? '' : ' is-off' ),
						role: 'radio',
						'aria-checked': on ? 'true' : 'false',
						'aria-disabled': free ? null : 'true',
						onclick: function () {
							if ( ! free || on ) {
								return;
							}
							state.variant = x.variant;
							state.slot = '';
							drawTimes();
							emit();
							var first = dom.times.querySelector( '.dys-group select, .dys-group .dys-opt:not(.is-off)' );
							if ( first ) {
								first.focus();
							}
						}
					}, [
						h( 'span', { class: 'dys-type-head' }, [ h( 'span', { class: 'dys-type-label', text: x.label } ), h( 'span', { class: 'dys-price', text: x.priceText } ) ] ),
						x.window ? h( 'span', { class: 'dys-type-window', text: x.window } ) : null,
						x.note ? h( 'span', { class: 'dys-type-note', text: x.note } ) : null,
						// A kind closed for another reason (e.g. Pro minimum order) says why in its note, not "full".
						free || x.locked ? null : h( 'span', { class: 'dys-type-note', text: t.full } )
					] ) );
				} );
				dom.times.appendChild( types );
			}

			if ( g ) {
				var fullMode = d.fullTimes || 'show';
				var shown = fullMode === 'show' ? g.options : g.options.filter( function ( o ) {
					return o.available || o.key === state.slot;
				} );
				var busy = fullMode === 'contact' ? busyText( g ) : '';
				var id = 'dys-g' + seq;
				var box = h( 'div', { class: 'dys-group dys-type-' + g.type + ' is-picked', role: 'group', 'aria-labelledby': id } );
				box.appendChild( h( 'div', { class: 'dys-group-head', id: id }, [
					h( 'span', { class: 'dys-group-label', text: groups.length > 1 ? t.pickTime : g.label + ( g.window ? ' (' + g.window + ')' : '' ) } ),
					groups.length > 1 ? null : h( 'span', { class: 'dys-price', text: g.priceText } )
				] ) );
				if ( g.type === 'exact' || g.type === 'night' || style === 'select' ) {
					var sel = h( 'select', { class: 'dys-select', name: 'dayslot_ui_time', 'aria-labelledby': id, onchange: function () {
						if ( sel.value ) {
							choose( g.variant, sel.value );
						}
					} }, [ h( 'option', { value: '', text: t.pickTime } ) ] );
					shown.forEach( function ( o ) {
						sel.appendChild( h( 'option', { value: o.key, disabled: ! o.available, selected: o.key === state.slot, text: optionText( o ) } ) );
					} );
					box.appendChild( sel );
				} else {
					var list = h( 'div', { class: 'dys-opts', role: 'radiogroup', 'aria-labelledby': id } );
					shown.forEach( function ( o ) {
						var on = o.key === state.slot;
						list.appendChild( h( 'button', {
							type: 'button',
							class: 'dys-opt' + ( on ? ' is-selected' : '' ) + ( o.available ? '' : ' is-off' ),
							role: 'radio',
							'aria-checked': on ? 'true' : 'false',
							'aria-disabled': o.available ? null : 'true',
							onclick: function () {
								if ( o.available ) {
									choose( g.variant, o.key );
								}
							}
						}, [ h( 'span', { class: 'dys-opt-time', text: optionText( o ) } ) ] ) );
					} );
					box.appendChild( list );
				}
				if ( busy && d.fullContact ) {
					box.appendChild( h( 'p', { class: 'dys-full-note', text: String( d.fullContact ).replace( '{times}', busy ) } ) );
				}
				dom.times.appendChild( box );
			}
			extensions.forEach( function ( x ) {
				if ( x.timesDrawn ) {
					x.timesDrawn( api, dom.times );
				}
			} );
		}

		function noTime() {
			return ( d.noTimes || [] ).indexOf( state.mode ) !== -1;
		}

		function loadTimes() {
			if ( ! dom.times ) {
				return;
			}
			var my = ++seq;
			if ( noTime() ) {
				groups = [];
				dom.times.innerHTML = '';
				return;
			}
			if ( ! state.date ) {
				groups = [];
				message( t.pickDate );
				return;
			}
			message( t.loading );
			var req = opts.demo ? Promise.resolve( { success: true, data: { groups: opts.demo } } ) : get( d.slotsUrl, {
				date: state.date,
				mode: state.mode,
				location: state.location,
				exclude: d.excludeOrder || 0
			} );
			req.then( function ( res ) {
				if ( my !== seq ) {
					return;
				}
				var data = res && res.success ? res.data : {};
				groups = data.groups || [];
				var any = null;
				var keep = false;
				groups.forEach( function ( g ) {
					g.options.forEach( function ( o ) {
						if ( o.available && ! any ) {
							any = { v: g.variant, k: o.key };
						}
						if ( o.available && g.variant === state.variant && o.key === state.slot ) {
							keep = true;
						}
					} );
				} );
				if ( ! any ) {
					message( data.error || t.noSlots );
				} else {
					if ( ! keep ) {
						// Keep the chosen kind while it still has free times; the time itself is chosen again.
						var still = groups.some( function ( g ) {
							return g.variant === state.variant && isFree( g );
						} );
						state.slot = d.autoSelect ? any.k : '';
						state.variant = d.autoSelect ? any.v : ( still ? state.variant : '' );
					}
					drawTimes();
				}
				emit();
			} ).catch( function () {
				if ( my === seq ) {
					message( t.noSlots );
				}
			} );
		}

		api = {
			root: root,
			data: d,
			opts: opts,
			get: function () {
				return { date: state.date, slot: state.slot, variant: state.variant, mode: state.mode, location: state.location, fields: state.fields };
			},
			set: function ( changes, reload ) {
				Object.keys( changes ).forEach( function ( k ) {
					state[ k ] = changes[ k ];
				} );
				if ( reload ) {
					drawCalendar();
					loadTimes();
				}
				emit();
			},
			setField: function ( id, value ) {
				state.fields[ id ] = value;
				emit();
			},
			after: function ( name ) {
				var s = { method: dom.mode, date: dom.date, time: dom.time }[ name ];
				return s ? s.after : null;
			},
			addStep: function ( name, title ) {
				return step( name, title );
			}
		};

		extensions.forEach( function ( x ) {
			if ( x.init ) {
				x.init( api );
			}
		} );
		syncModes();
		drawCalendar();
		if ( ! opts.displayOnly ) {
			emit();
			loadTimes();
		}
		if ( d.match && ! opts.demo ) {
			matchCheckout( root, d.styleSet || [] );
			// Block checkouts and builders draw their buttons a moment later.
			setTimeout( function () {
				matchCheckout( root, d.styleSet || [] );
			}, 1500 );
		}
		return api;
	}

	/* ---------- "match my checkout": colours, corners and font of the page's own fields and button ---------- */

	function solid( c ) {
		return c && c !== 'transparent' && ! /rgba\([^)]*,\s*0\)$/.test( c ) ? c : '';
	}
	function matchCheckout( root, fixed ) {
		var form = root.closest( 'form' ) || document;
		var input = form.querySelector( 'input[type=text]:not([name^=dayslot]), input[type=email], input[type=tel]' );
		var btn = document.querySelector( '#place_order, .wc-block-components-checkout-place-order-button, .wfacp-order-place-btn-wrap button, form.checkout button[type=submit]' );
		function put( key, prop, value ) {
			if ( value && fixed.indexOf( key ) === -1 ) {
				root.style.setProperty( prop, value );
			}
		}
		if ( input && input.offsetParent ) {
			var is = getComputedStyle( input );
			put( 'border', '--dys-border', solid( is.borderTopColor ) );
			put( 'text', '--dys-text', solid( is.color ) );
			put( 'radius_input', '--dys-radius-input', is.borderTopLeftRadius );
			put( 'radius', '--dys-radius', is.borderTopLeftRadius );
			if ( fixed.indexOf( 'font' ) === -1 ) {
				root.style.fontFamily = is.fontFamily;
			}
		}
		if ( btn && btn.offsetParent ) {
			var bs = getComputedStyle( btn );
			var bg = solid( bs.backgroundColor );
			if ( bg ) {
				put( 'primary', '--dys-primary', bg );
				put( 'on_primary', '--dys-on-primary', solid( bs.color ) );
			}
			put( 'radius_btn', '--dys-radius-btn', bs.borderTopLeftRadius );
		}
	}

	/* ---------- classic checkout box ---------- */

	function debounce( fn, ms ) {
		var timer;
		return function () {
			clearTimeout( timer );
			timer = setTimeout( fn, ms );
		};
	}

	function mountBox( box ) {
		if ( box.getAttribute( 'data-dys-mounted' ) ) {
			return;
		}
		box.setAttribute( 'data-dys-mounted', '1' );
		var c = {};
		try {
			c = JSON.parse( box.getAttribute( 'data-choice' ) || '{}' );
		} catch ( e ) {}
		var form = box.closest( 'form' ) || document.querySelector( 'form.checkout' );
		var inputs = {};
		box.querySelectorAll( 'input[type=hidden][name^=dayslot_]' ).forEach( function ( i ) {
			// A manually placed box may sit outside the checkout form: move the inputs into it.
			if ( form && ! form.contains( i ) ) {
				form.appendChild( i );
			}
			inputs[ i.name.slice( 'dayslot_'.length ) ] = i;
		} );
		var update = debounce( function () {
			if ( window.jQuery ) {
				window.jQuery( document.body ).trigger( 'update_checkout' );
			}
		}, 250 );
		mount( box.querySelector( '.dys-picker-mount' ), {
			date: c.date,
			slot: c.slot,
			variant: c.variant,
			mode: c.mode,
			location: c.location,
			fields: c.fields || {},
			onChange: function ( v ) {
				var changed = false;
				Object.keys( inputs ).forEach( function ( k ) {
					var val = k === 'fields' ? JSON.stringify( v.fields || {} ) : ( v[ k ] || '' );
					if ( inputs[ k ].value !== val ) {
						inputs[ k ].value = val;
						changed = changed || k !== 'fields' || !! ( window.dayslotData || {} ).fieldsPriced;
					}
				} );
				if ( changed ) {
					update();
				}
			}
		} );
	}

	/**
	 * A checkout that runs none of the WooCommerce hooks we use (some page builders):
	 * build the box in the checkout form, before the payment section.
	 */
	function autoBox() {
		var cfg = ( window.dayslotData || {} ).autoBox;
		var form = document.querySelector( 'form.checkout' );
		if ( ! cfg || ! form || document.querySelector( '.dys-field' ) ) {
			return;
		}
		var box = h( 'div', { class: 'dys-field dys-auto', id: 'dayslot_field', 'data-choice': JSON.stringify( cfg.choice || {} ) } );
		( cfg.inputs || [] ).forEach( function ( name ) {
			var v = ( cfg.choice || {} )[ name ];
			box.appendChild( h( 'input', { type: 'hidden', name: 'dayslot_' + name, value: name === 'fields' ? JSON.stringify( v || {} ) : ( v || '' ) } ) );
		} );
		box.appendChild( h( 'div', { class: 'dys-picker-mount' } ) );
		box.appendChild( h( 'div', { class: 'dys-notice', 'aria-live': 'polite' } ) );
		var anchor = form.querySelector( '#payment, .woocommerce-checkout-payment, #order_review, .wfacp_payment, #place_order' );
		var section = anchor && anchor.closest( '.wfacp-section' );
		anchor = section || anchor;
		if ( anchor && anchor.parentNode ) {
			anchor.parentNode.insertBefore( box, anchor );
		} else {
			form.appendChild( box );
		}
	}

	function boot() {
		// The Checkout block script mounts the picker itself — but only where a Checkout block really is
		// (FunnelKit and other builders can replace the block page with their own form).
		if ( window.dayslotBlock && document.querySelector( '.wp-block-woocommerce-checkout, .wc-block-checkout' ) ) {
			return;
		}
		autoBox();
		mountAll();
		// Checkout builders (Fluid Checkout, CartFlows …) redraw parts of the form on the fly, and WooCommerce
		// then prints our box again. Keep exactly one: a working box stays, a new copy is removed; if the working
		// box was redrawn away, the new one starts with the choice kept in the session.
		if ( window.MutationObserver ) {
			var pending = false;
			new MutationObserver( function () {
				if ( ! pending ) {
					pending = true;
					setTimeout( function () {
						pending = false;
						mountAll();
					}, 50 );
				}
			} ).observe( document.body, { childList: true, subtree: true } );
		}
	}

	function mountAll() {
		document.querySelectorAll( '.dys-field:not([data-dys-mounted])' ).forEach( function ( box ) {
			if ( document.querySelector( '.dys-field[data-dys-mounted]' ) ) {
				box.parentNode.removeChild( box );
			} else {
				mountBox( box );
			}
		} );
	}

	window.DayslotPicker = {
		mount: mount,
		mountBox: mountBox,
		extend: function ( x ) {
			extensions.push( x );
		},
		h: h
	};

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		setTimeout( boot, 0 );
	}
} )();
