/**
 * Admin delivery calendar: month / week / day views, order cards, drag & drop, blocking.
 * Add-ons: DayslotCal.extend( { toolbar( app, el ), card( app, ev, body ) → true if handled,
 *   emptyClick( app, date, time ), move( app, ev, date, slot, variant ) → Promise|false,
 *   dayFoot( app, date, info ) → element added under a month day } ).
 */
( function () {
	'use strict';

	var C = window.dayslotCal || {};
	var t = C.i18n || {};
	var ext = [];
	var HOUR = 48;

	function pad( n ) {
		return ( n < 10 ? '0' : '' ) + n;
	}
	function ymd( d ) {
		return d.getFullYear() + '-' + pad( d.getMonth() + 1 ) + '-' + pad( d.getDate() );
	}
	function parse( s ) {
		var p = String( s || '' ).split( '-' );
		return new Date( +p[ 0 ], +p[ 1 ] - 1, +p[ 2 ] );
	}
	function add( d, n ) {
		var x = new Date( d.getTime() );
		x.setDate( x.getDate() + n );
		return x;
	}
	function mins( s ) {
		var p = String( s || '' ).split( ':' );
		return p.length === 2 ? +p[ 0 ] * 60 + +p[ 1 ] : null;
	}
	function hm( m ) {
		m = Math.max( 0, Math.min( 1439, m ) );
		return pad( Math.floor( m / 60 ) ) + ':' + pad( m % 60 );
	}
	function fmt( s ) {
		var p = String( s || '' ).split( '-' );
		return p.length === 2 ? p[ 0 ] + ' – ' + p[ 1 ] : String( s || '' );
	}
	function dayMonth( d ) {
		var dm = ( C.dateMonths || [] )[ d.getMonth() ];
		return dm ? dm.replace( '%d', d.getDate() ) : d.getDate() + ' ' + C.months[ d.getMonth() ];
	}
	function longDate( d ) {
		return C.days[ d.getDay() ] + ', ' + dayMonth( d ) + ' ' + d.getFullYear();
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
			if ( c !== null && c !== undefined && c !== false ) {
				el.appendChild( typeof c === 'string' ? document.createTextNode( c ) : c );
			}
		} );
		return el;
	}
	function ajax( action, params, method ) {
		var body = new URLSearchParams( Object.assign( { action: action, nonce: C.nonce }, params || {} ) );
		var req = method === 'POST' ? fetch( C.ajax, { method: 'POST', credentials: 'same-origin', body: body } ) : fetch( C.ajax + '?' + body.toString(), { credentials: 'same-origin' } );
		return req.then( function ( r ) {
			return r.json();
		} ).then( function ( res ) {
			if ( ! res || ! res.success ) {
				throw new Error( res && res.data && res.data.message ? res.data.message : t.error );
			}
			return res.data;
		} );
	}

	var app = {
		view: window.innerWidth < 783 ? 'day' : 'month',
		cursor: parse( C.today ),
		data: { events: [], days: {}, windows: [] },
		el: null,
		h: h,
		ajax: ajax,
		ymd: ymd,
		parse: parse,
		fmt: fmt,
		reload: function () {
			return load();
		},
		modal: modal,
		closeModal: closeModal,
		confirm: confirmMove
	};

	/* ---------- range & loading ---------- */

	function range() {
		var c = app.cursor;
		if ( app.view === 'month' ) {
			var first = new Date( c.getFullYear(), c.getMonth(), 1 );
			var start = add( first, -( ( first.getDay() - C.firstDay + 7 ) % 7 ) );
			var last = new Date( c.getFullYear(), c.getMonth() + 1, 0 );
			var end = add( last, ( C.firstDay + 6 - last.getDay() + 7 ) % 7 );
			return [ start, end ];
		}
		if ( app.view === 'week' ) {
			var s = add( c, -( ( c.getDay() - C.firstDay + 7 ) % 7 ) );
			return [ s, add( s, 6 ) ];
		}
		return [ c, c ];
	}

	var loading = 0;
	function load() {
		var r = range();
		var my = ++loading;
		app.el.classList.add( 'is-loading' );
		return ajax( 'dayslot_cal_events', { start: ymd( r[ 0 ] ), end: ymd( r[ 1 ] ) } ).then( function ( data ) {
			if ( my !== loading ) {
				return;
			}
			app.data = data;
			render();
		} ).catch( function ( e ) {
			window.alert( e.message );
		} ).then( function () {
			app.el.classList.remove( 'is-loading' );
		} );
	}

	// Filters in the toolbar: way (delivery / pickup), order status, product.
	app.filter = { mode: '', status: '', product: '' };
	function shown( ev ) {
		var f = app.filter;
		if ( f.mode && ( ev.mode || 'delivery' ) !== f.mode ) {
			return false;
		}
		if ( ( f.status || f.product ) && ev.kind !== 'order' ) {
			return false;
		}
		if ( f.status && ev.status !== f.status ) {
			return false;
		}
		return ! f.product || ( ev.products || [] ).indexOf( f.product ) !== -1;
	}
	function eventsOn( key ) {
		return app.data.events.filter( function ( ev ) {
			return ev.date === key && shown( ev );
		} ).sort( function ( a, b ) {
			return ( a.start || '99' ).localeCompare( b.start || '99' );
		} );
	}

	/* ---------- toolbar ---------- */

	function title() {
		var c = app.cursor;
		if ( app.view === 'month' ) {
			return C.months[ c.getMonth() ] + ' ' + c.getFullYear();
		}
		if ( app.view === 'week' ) {
			var r = range();
			return dayMonth( r[ 0 ] ) + ' – ' + dayMonth( r[ 1 ] ) + ' ' + r[ 1 ].getFullYear();
		}
		return longDate( c );
	}

	function step( dir ) {
		var c = app.cursor;
		if ( app.view === 'month' ) {
			app.cursor = new Date( c.getFullYear(), c.getMonth() + dir, 1 );
		} else {
			app.cursor = add( c, dir * ( app.view === 'week' ? 7 : 1 ) );
		}
		load();
	}

	function setView( v, date ) {
		app.view = v;
		if ( date ) {
			app.cursor = date;
		}
		load();
	}

	function toolbar() {
		var bar = h( 'div', { class: 'dys-cal-toolbar' }, [
			h( 'div', { class: 'dys-cal-navs' }, [
				h( 'button', { type: 'button', class: 'button', 'aria-label': t.prev, onclick: function () {
					step( -1 );
				} }, [ '‹' ] ),
				h( 'button', { type: 'button', class: 'button', onclick: function () {
					app.cursor = parse( C.today );
					load();
				} }, [ t.today ] ),
				h( 'button', { type: 'button', class: 'button', 'aria-label': t.next, onclick: function () {
					step( 1 );
				} }, [ '›' ] )
			] ),
			h( 'h2', { class: 'dys-cal-title', 'aria-live': 'polite', text: title() } ),
			h( 'div', { class: 'dys-cal-views', role: 'group' }, [ 'month', 'week', 'day' ].map( function ( v ) {
				return h( 'button', { type: 'button', class: 'button' + ( app.view === v ? ' button-primary' : '' ), 'aria-pressed': app.view === v ? 'true' : 'false', onclick: function () {
					setView( v );
				} }, [ t[ v ] ] );
			} ) )
		] );
		bar.appendChild( filters() );
		var extra = h( 'div', { class: 'dys-cal-extra' } );
		ext.forEach( function ( x ) {
			if ( x.toolbar ) {
				x.toolbar( app, extra );
			}
		} );
		bar.appendChild( extra );
		return bar;
	}

	/* ---------- quick block ---------- */

	function quickSend( data ) {
		return ajax( 'dayslot_cal_quick_block', data, 'POST' ).then( load ).catch( function ( er ) {
			window.alert( er.message );
		} );
	}

	function quickLabel( b, points ) {
		var what = [ b.date === C.today ? t.today : longDate( parse( b.date ) ) ];
		what.push( b.slot ? fmt( b.slot ) : b.from + '–' + ( '23:59' === b.to ? '24:00' : b.to ) );
		var kind = ( C.variants || [] ).filter( function ( v ) {
			return v.id === b.variant;
		} )[ 0 ];
		if ( kind ) {
			what.push( kind.label );
		} else if ( b.mode ) {
			what.push( t[ b.mode ] );
		}
		if ( b.location && points[ b.location ] ) {
			what.push( points[ b.location ] );
		}
		return what.join( ' · ' );
	}

	// Every hour and interval of the chosen day, kind by kind: a click blocks only that one.
	function quickTimes( box ) {
		var date = app.quickDate || C.today;
		var key = date + '|' + ( app.quickPoint || '' );
		if ( ! app.quickKinds || app.quickKinds.key !== key ) {
			app.quickKinds = { key: key, kinds: [] };
			ajax( 'dayslot_cal_quick_times', { date: date, location: app.quickPoint || '' } ).then( function ( res ) {
				app.quickKinds = { key: key, kinds: res.kinds };
				render();
			} ).catch( function ( er ) {
				window.alert( er.message );
			} );
		}
		app.quickKinds.kinds.forEach( function ( k ) {
			var grid = h( 'div', { class: 'dys-qb-slots', 'data-kind': k.id } );
			k.slots.forEach( function ( o ) {
				var found = ( app.data.quick || [] ).filter( function ( b ) {
					return b.slot === o.key && b.variant === k.id && b.date === date && ( b.location || '' ) === ( app.quickPoint || '' );
				} )[ 0 ];
				grid.appendChild( h( 'button', { type: 'button', class: 'button button-small dys-qb-slot' + ( found ? ' is-on' : '' ), 'aria-pressed': found ? 'true' : 'false', 'data-slot': o.key, onclick: function () {
					quickSend( found ? { remove: found.id } : { date: date, slot: o.key, variant: k.id, mode: k.mode, location: app.quickPoint || '' } );
				} }, [ ( found ? '🔒 ' : '' ) + o.label ] ) );
			} );
			box.appendChild( h( 'div', { class: 'dys-qb-kind' }, [ h( 'strong', { text: k.label } ), grid ] ) );
		} );
	}

	function quickPanel() {
		if ( ! C.canBlock ) {
			return null;
		}
		var points = C.points || {};
		var box = h( 'div', { class: 'dys-qb' + ( app.quickOpen ? ' is-open' : '' ) } );
		var list = app.data.quick || [];
		box.appendChild( h( 'div', { class: 'dys-qb-head' }, [
			h( 'button', { type: 'button', class: 'button dys-qb-toggle', 'aria-expanded': app.quickOpen ? 'true' : 'false', onclick: function () {
				app.quickOpen = ! app.quickOpen;
				render();
			} }, [ '🔒 ' + t.quickBlock ] )
		] ) );
		if ( list.length ) {
			box.appendChild( h( 'div', { class: 'dys-qb-list' }, [ h( 'strong', { text: t.quickActive } ) ].concat( list.map( function ( b ) {
				return h( 'span', { class: 'dys-qb-item' }, [
					h( 'span', { text: quickLabel( b, points ) } ),
					h( 'button', { type: 'button', class: 'button button-small', onclick: function () {
						quickSend( { remove: b.id } );
					} }, [ t.unblock ] )
				] );
			} ) ) ) );
		}
		if ( ! app.quickOpen ) {
			return box;
		}
		var point = null;
		if ( Object.keys( points ).length > 1 ) {
			point = h( 'select', { 'aria-label': t.quickPoints, class: 'dys-qb-point', onchange: function () {
				app.quickPoint = point.value;
				render();
			} }, [ h( 'option', { value: '', text: t.quickPoints } ) ].concat( Object.keys( points ).map( function ( id ) {
				return h( 'option', { value: id, selected: id === app.quickPoint, text: points[ id ] } );
			} ) ) );
		}
		// What a time range stops: everything, one way, or one kind.
		var scopeOptions = [ h( 'option', { value: '', text: t.quickAll } ) ];
		if ( C.modes && C.modes.pickup && C.modes.delivery ) {
			scopeOptions.push( h( 'option', { value: 'mode:delivery', text: t.delivery } ) );
			scopeOptions.push( h( 'option', { value: 'mode:pickup', text: t.pickup } ) );
		}
		( C.variants || [] ).forEach( function ( v ) {
			scopeOptions.push( h( 'option', { value: 'kind:' + v.id, text: v.label } ) );
		} );
		var scope = h( 'select', { 'aria-label': t.quickWhat, class: 'dys-qb-scope' }, scopeOptions );
		function who( data ) {
			var v = scope.value;
			data.mode = 0 === v.indexOf( 'mode:' ) ? v.slice( 5 ) : ( 0 === v.indexOf( 'kind:' ) ? 'delivery' : '' );
			data.variant = 0 === v.indexOf( 'kind:' ) ? v.slice( 5 ) : '';
			data.location = app.quickPoint || '';
			return data;
		}
		var day = app.quickDate || C.today;
		var date = h( 'input', { type: 'date', class: 'dys-qb-date', value: day, min: C.today, onchange: function () {
			if ( date.value ) {
				app.quickDate = date.value;
				render();
			}
		} } );
		var from = h( 'input', { type: 'time', class: 'dys-qb-from', value: '' } );
		var to = h( 'input', { type: 'time', class: 'dys-qb-to', value: '' } );
		var form = h( 'div', { class: 'dys-qb-form' }, [
			h( 'p', { class: 'dys-qb-help', text: t.quickHelp } ),
			point ? h( 'div', { class: 'dys-qb-row' }, [ point ] ) : null,
			h( 'h4', { text: t.quickSlots } ),
			h( 'div', { class: 'dys-qb-row' }, [ date ] )
		] );
		quickTimes( form );
		form.appendChild( h( 'h4', { text: t.quickRange } ) );
		form.appendChild( h( 'div', { class: 'dys-qb-row' }, [ scope ] ) );
		form.appendChild( h( 'div', { class: 'dys-qb-row' }, [ h( 'span', { text: t.quickNow } ) ].concat( [ [ '1', t.quick1 ], [ '2', t.quick2 ], [ '4', t.quick4 ], [ 'end', t.quickEnd ] ].map( function ( p ) {
			return h( 'button', { type: 'button', class: 'button button-primary', 'data-preset': p[ 0 ], onclick: function () {
				quickSend( who( { preset: p[ 0 ] } ) );
			} }, [ p[ 1 ] ] );
		} ) ) ) );
		form.appendChild( h( 'div', { class: 'dys-qb-row' }, [
			h( 'span', { text: t.quickOwn } ),
			h( 'label', {}, [ t.quickFrom + ' ', from ] ),
			h( 'label', {}, [ t.quickTo + ' ', to ] ),
			h( 'button', { type: 'button', class: 'button dys-qb-own', onclick: function () {
				quickSend( who( { date: date.value, from: from.value, to: to.value } ) );
			} }, [ t.block ] )
		] ) );
		box.appendChild( form );
		return box;
	}

	function filters() {
		function select( key, label, all, options ) {
			var sel = h( 'select', { 'aria-label': label, class: app.filter[ key ] ? 'is-on' : '', onchange: function () {
				app.filter[ key ] = sel.value;
				render();
			} }, [ h( 'option', { value: '', text: all } ) ] );
			Object.keys( options ).forEach( function ( v ) {
				sel.appendChild( h( 'option', { value: v, selected: v === app.filter[ key ], text: options[ v ] } ) );
			} );
			return sel;
		}
		var products = {};
		app.data.events.forEach( function ( ev ) {
			( ev.products || [] ).forEach( function ( p ) {
				products[ p ] = p;
			} );
		} );
		if ( app.filter.product ) {
			products[ app.filter.product ] = app.filter.product;
		}
		var sorted = {};
		Object.keys( products ).sort().forEach( function ( p ) {
			sorted[ p ] = p;
		} );
		var box = h( 'div', { class: 'dys-cal-filters' } );
		if ( C.modes && C.modes.pickup ) {
			box.appendChild( select( 'mode', t.filterMode, t.allModes, { delivery: t.delivery, pickup: t.pickup } ) );
		}
		box.appendChild( select( 'status', t.status, t.allStatuses, C.statuses || {} ) );
		box.appendChild( select( 'product', t.items, t.allProducts, sorted ) );
		return box;
	}

	function legend() {
		return h( 'div', { class: 'dys-cal-legend' }, [
			h( 'span', { class: 'dys-lg dys-lg-delivery' }, [ t.legendOrder ] ),
			C.modes && C.modes.pickup ? h( 'span', { class: 'dys-lg dys-lg-pickup' }, [ t.legendPick ] ) : null,
			C.pro ? h( 'span', { class: 'dys-lg dys-lg-entry' }, [ t.legendEntry ] ) : null,
			h( 'span', { class: 'dys-lg dys-lg-blocked' }, [ t.blocked ] ),
			h( 'span', { class: 'dys-cal-hint' }, [ t.dragHint ] )
		] );
	}

	/* ---------- event chips ---------- */

	function chip( ev, compact ) {
		var time = ev.start ? ( ev.end && ev.slot && ev.slot.indexOf( '-' ) > 0 ? ev.start + '–' + ev.end : ev.start ) : '';
		var el = h( 'button', {
			type: 'button',
			class: 'dys-ev dys-ev-' + ev.kind + ' dys-ev-mode-' + ( ev.mode || 'delivery' ) + ' dys-st-' + ( ev.status || 'none' ) + ( ev.occupies === false ? ' dys-ev-free' : '' ),
			draggable: ev.movable ? 'true' : null,
			title: [ time, ev.number, ev.title ].filter( Boolean ).join( ' ' ),
			onclick: function ( e ) {
				e.stopPropagation();
				openCard( ev );
			},
			ondragstart: function ( e ) {
				e.dataTransfer.setData( 'text/plain', ev.kind + ':' + ev.id );
				e.dataTransfer.effectAllowed = 'move';
				app.dragging = ev;
				el.classList.add( 'is-dragging' );
			},
			ondragend: function () {
				el.classList.remove( 'is-dragging' );
			}
		}, [
			time ? h( 'b', { class: 'dys-ev-time', text: time } ) : null,
			compact ? null : h( 'span', { class: 'dys-ev-num', text: ev.number || '' } ),
			h( 'span', { class: 'dys-ev-title', text: ev.title || '' } )
		] );
		return el;
	}

	/* ---------- drop targets ---------- */

	function variantOf( ev ) {
		return ( C.variants || [] ).filter( function ( v ) {
			return v.id === ev.variant;
		} )[ 0 ] || null;
	}

	function slotAt( ev, minutes ) {
		var v = variantOf( ev );
		if ( ! v ) {
			if ( ev.slot && ev.slot.indexOf( '-' ) > 0 ) {
				var len = mins( ev.slot.split( '-' )[ 1 ] ) - mins( ev.slot.split( '-' )[ 0 ] );
				return hm( minutes ) + '-' + hm( minutes + ( len > 0 ? len : 60 ) );
			}
			return hm( minutes );
		}
		if ( v.type === 'night' ) {
			return ev.slot;
		}
		var best = null;
		var bestD = 1e9;
		v.slots.forEach( function ( s ) {
			var a = mins( s.split( '-' )[ 0 ] );
			var b = s.indexOf( '-' ) > 0 ? mins( s.split( '-' )[ 1 ] ) : a + 1;
			var dist = minutes >= a && minutes < b ? 0 : Math.abs( minutes - a );
			if ( dist < bestD ) {
				bestD = dist;
				best = s;
			}
		} );
		return best || ev.slot;
	}

	function dropZone( el, date, minutesFn ) {
		el.addEventListener( 'dragover', function ( e ) {
			if ( app.dragging ) {
				e.preventDefault();
				el.classList.add( 'is-over' );
			}
		} );
		el.addEventListener( 'dragleave', function () {
			el.classList.remove( 'is-over' );
		} );
		el.addEventListener( 'drop', function ( e ) {
			e.preventDefault();
			el.classList.remove( 'is-over' );
			var ev = app.dragging;
			app.dragging = null;
			if ( ! ev ) {
				return;
			}
			var slot = minutesFn ? slotAt( ev, minutesFn( e ) ) : ev.slot;
			if ( date === ev.date && slot === ev.slot ) {
				return;
			}
			move( ev, date, slot, ev.variant );
		} );
	}

	function move( ev, date, slot, variant ) {
		for ( var i = 0; i < ext.length; i++ ) {
			if ( ext[ i ].move ) {
				var r = ext[ i ].move( app, ev, date, slot, variant );
				if ( r ) {
					return r;
				}
			}
		}
		if ( ev.kind !== 'order' ) {
			return null;
		}
		var label = longDate( parse( date ) ) + ( slot ? ', ' + fmt( slot ) : '' );
		return confirmMove( t.moveTo.replace( '%1$s', ev.number ).replace( '%2$s', label ), ev.email ).then( function ( notify ) {
			if ( notify === null ) {
				return;
			}
			return ajax( 'dayslot_cal_move', { id: ev.id, date: date, slot: slot || '', variant: variant || '', notify: notify ? 1 : '' }, 'POST' ).then( load );
		} ).catch( function ( e ) {
			window.alert( e.message );
		} );
	}

	/* ---------- modal ---------- */

	var dialog = null;
	function modal( heading, body, footer ) {
		closeModal();
		dialog = h( 'div', { class: 'dys-modal-backdrop', onclick: function ( e ) {
			if ( e.target === dialog ) {
				closeModal();
			}
		} }, [
			h( 'div', { class: 'dys-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dys-modal-title' }, [
				h( 'div', { class: 'dys-modal-head' }, [
					h( 'h2', { id: 'dys-modal-title', text: heading } ),
					h( 'button', { type: 'button', class: 'dys-modal-x', 'aria-label': t.close, onclick: closeModal }, [ '×' ] )
				] ),
				h( 'div', { class: 'dys-modal-body' }, [ body ] ),
				footer ? h( 'div', { class: 'dys-modal-foot' }, [ footer ] ) : null
			] )
		] );
		document.body.appendChild( dialog );
		document.addEventListener( 'keydown', escClose );
		var f = dialog.querySelector( 'input, select, textarea, .button-primary, button' );
		if ( f ) {
			f.focus();
		}
		return dialog;
	}
	function escClose( e ) {
		if ( e.key === 'Escape' ) {
			closeModal();
		}
	}
	function closeModal() {
		if ( dialog ) {
			dialog.remove();
			dialog = null;
			document.removeEventListener( 'keydown', escClose );
		}
	}

	/**
	 * Resolves true (email), false (no email) or null (cancel).
	 */
	function confirmMove( question, email ) {
		return new Promise( function ( resolve ) {
			var done = function ( v ) {
				closeModal();
				resolve( v );
			};
			modal( question, h( 'p', { text: email ? t.notifyQ + ' (' + email + ')' : '' } ), h( 'div', { class: 'dys-btns' }, [
				email ? h( 'button', { type: 'button', class: 'button button-primary', onclick: function () {
					done( true );
				} }, [ t.saveNotify ] ) : null,
				h( 'button', { type: 'button', class: 'button' + ( email ? '' : ' button-primary' ), onclick: function () {
					done( false );
				} }, [ t.saveQuiet ] ),
				h( 'button', { type: 'button', class: 'button-link', onclick: function () {
					done( null );
				} }, [ t.cancel ] )
			] ) );
		} );
	}

	/* ---------- card ---------- */

	function row( label, value, node ) {
		if ( ! value && ! node ) {
			return null;
		}
		return h( 'div', { class: 'dys-card-row' }, [ h( 'dt', { text: label } ), h( 'dd', {}, [ node || String( value ) ] ) ] );
	}

	function timeSelect( ev ) {
		var sel = h( 'select', { class: 'dys-card-time' } );
		sel.appendChild( h( 'option', { value: '|', text: '—' } ) );
		var found = false;
		if ( ev.mode === 'delivery' ) {
			( C.variants || [] ).forEach( function ( v ) {
				var g = h( 'optgroup', { label: v.label } );
				v.slots.forEach( function ( s ) {
					var on = ! found && s === ev.slot && ( ! ev.variant || ev.variant === v.id );
					found = found || on;
					g.appendChild( h( 'option', { value: v.id + '|' + s, selected: on, text: fmt( s ) } ) );
				} );
				sel.appendChild( g );
			} );
		}
		if ( ! found && ev.slot ) {
			sel.appendChild( h( 'option', { value: ( ev.variant || '' ) + '|' + ev.slot, selected: true, text: fmt( ev.slot ) } ) );
		}
		return sel;
	}

	function openCard( ev ) {
		var body = h( 'div', { class: 'dys-card' } );
		for ( var i = 0; i < ext.length; i++ ) {
			if ( ext[ i ].card && ext[ i ].card( app, ev, body ) ) {
				return;
			}
		}
		if ( ev.kind !== 'order' ) {
			return;
		}
		var dl = h( 'dl', { class: 'dys-card-list' }, [
			row( t.date, longDate( parse( ev.date ) ) + ( ev.slot ? ', ' + fmt( ev.slot ) : '' ) ),
			row( t.status, C.statuses[ ev.status ] || ev.status ),
			row( C.modes && C.modes.pickup ? t.delivery + ' / ' + t.pickup : t.delivery, ev.modeText ),
			row( t.customer, ev.title ),
			row( t.phone, ev.phone, ev.phone ? h( 'a', { href: 'tel:' + ev.phone.replace( /[^+\d]/g, '' ), text: ev.phone } ) : null ),
			row( t.address, ev.address, ev.address ? h( 'a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent( ev.address ), target: '_blank', rel: 'noopener', text: ev.address } ) : null ),
			row( t.items, ( ev.items || [] ).join( ', ' ) ),
			row( t.shipping, ev.shipping ),
			row( t.total, ev.total )
		] );
		( ev.details || [] ).forEach( function ( d ) {
			dl.appendChild( row( d[ 0 ], d[ 1 ] ) );
		} );
		if ( ev.note ) {
			dl.appendChild( row( t.note, ev.note ) );
		}
		body.appendChild( dl );

		var form = h( 'div', { class: 'dys-card-form', hidden: true } );
		var date = h( 'input', { type: 'date', value: ev.date, class: 'dys-card-date' } );
		var time = timeSelect( ev );
		var notify = h( 'input', { type: 'checkbox', checked: C.notify && !! ev.email } );
		form.appendChild( h( 'p', {}, [ h( 'label', {}, [ t.date, date ] ) ] ) );
		form.appendChild( h( 'p', {}, [ h( 'label', {}, [ t.time, time ] ) ] ) );
		if ( ev.email ) {
			form.appendChild( h( 'p', {}, [ h( 'label', { class: 'dys-inline' }, [ notify, ' ' + t.notifyQ ] ) ] ) );
		}
		form.appendChild( h( 'p', {}, [ h( 'button', { type: 'button', class: 'button button-primary', onclick: function () {
			var vt = time.value.split( '|' );
			ajax( 'dayslot_cal_move', { id: ev.id, date: date.value, variant: vt[ 0 ] || '', slot: vt[ 1 ] || '', notify: notify.checked ? 1 : '' }, 'POST' ).then( function () {
				closeModal();
				load();
			} ).catch( function ( e ) {
				window.alert( e.message );
			} );
		} }, [ t.save ] ) ] ) );
		body.appendChild( form );

		modal( ev.number + ' ' + ( ev.title || '' ), body, h( 'div', { class: 'dys-btns' }, [
			h( 'a', { class: 'button button-primary', href: ev.editUrl }, [ t.openOrder ] ),
			h( 'button', { type: 'button', class: 'button', onclick: function () {
				form.hidden = ! form.hidden;
				if ( ! form.hidden ) {
					date.focus();
				}
			} }, [ t.change ] ),
			// Pro "After the order": "Your order is ready" e-mail.
			ev.readyLabel ? h( 'button', { type: 'button', class: 'button', onclick: function ( e ) {
				var b = e.currentTarget;
				b.disabled = true;
				ajax( 'dayslot_ready_email', { id: ev.id }, 'POST' ).then( function () {
					b.textContent = '✓ ' + ev.readyLabel;
				} ).catch( function ( err ) {
					b.disabled = false;
					window.alert( err.message );
				} );
			} }, [ ( ev.readySent ? '✓ ' : '' ) + ev.readyLabel ] ) : null
		] ) );
	}

	/* ---------- block toggles ---------- */

	function blockBtn( key, slot, on ) {
		if ( ! C.canBlock || key < C.today ) {
			return null;
		}
		var label = slot ? ( on ? t.unblock : t.block ) : ( on ? t.unblockDay : t.blockDay );
		return h( 'button', { type: 'button', class: 'dys-lock' + ( on ? ' is-on' : '' ), title: label, 'aria-label': label + ( slot ? ' ' + fmt( slot ) : '' ) + ', ' + longDate( parse( key ) ), onclick: function ( e ) {
			e.stopPropagation();
			ajax( 'dayslot_cal_block', { date: key, slot: slot || '' }, 'POST' ).then( load ).catch( function ( er ) {
				window.alert( er.message );
			} );
		} }, [ h( 'span', { 'aria-hidden': 'true', text: on ? '🔒' : '🔓' } ), slot ? null : h( 'span', { class: 'dys-lock-text', text: label } ) ] );
	}

	function dayLimit( info ) {
		return typeof info.limit === 'number' ? info.limit : C.dayLimit;
	}

	function dayClasses( key, info ) {
		var c = [];
		if ( key === C.today ) {
			c.push( 'is-today' );
		}
		if ( key < C.today ) {
			c.push( 'is-past' );
		}
		if ( info.blocked ) {
			c.push( 'is-blocked' );
		} else if ( info.closed ) {
			c.push( 'is-closed' );
		} else if ( dayLimit( info ) > 0 && info.count >= dayLimit( info ) ) {
			c.push( 'is-full' );
		}
		if ( info.dayType && info.dayType !== 'weekday' ) {
			c.push( 'is-' + info.dayType );
		}
		return c.join( ' ' );
	}

	function count( info ) {
		return dayLimit( info ) > 0 ? info.count + '/' + dayLimit( info ) : ( info.count ? String( info.count ) : '' );
	}

	/* ---------- month ---------- */

	function monthView() {
		var r = range();
		var grid = h( 'div', { class: 'dys-month' } );
		for ( var i = 0; i < 7; i++ ) {
			var wd = ( C.firstDay + i ) % 7;
			grid.appendChild( h( 'div', { class: 'dys-month-wd', text: C.daysShort[ wd ] } ) );
		}
		for ( var d = r[ 0 ]; d <= r[ 1 ]; d = add( d, 1 ) ) {
			( function ( day ) {
				var key = ymd( day );
				var info = app.data.days[ key ] || { count: 0 };
				var other = day.getMonth() !== app.cursor.getMonth();
				var evs = eventsOn( key );
				var cell = h( 'div', { class: 'dys-month-day ' + dayClasses( key, info ) + ( other ? ' is-other' : '' ) } );
				cell.appendChild( h( 'div', { class: 'dys-day-top' }, [
					h( 'button', { type: 'button', class: 'dys-day-num', 'aria-label': longDate( day ), onclick: function () {
						setView( 'day', day );
					} }, [ String( day.getDate() ) ] ),
					h( 'span', { class: 'dys-day-count', text: count( info ) } )
				] ) );
				var list = h( 'div', { class: 'dys-day-evs' } );
				evs.slice( 0, 4 ).forEach( function ( ev ) {
					list.appendChild( chip( ev, true ) );
				} );
				if ( evs.length > 4 ) {
					list.appendChild( h( 'button', { type: 'button', class: 'dys-more', onclick: function () {
						setView( 'day', day );
					} }, [ '+' + ( evs.length - 4 ) ] ) );
				}
				cell.appendChild( list );
				if ( evs.length ) {
					cell.appendChild( h( 'span', { class: 'dys-dots', 'aria-hidden': 'true' }, evs.slice( 0, 6 ).map( function ( ev ) {
						return h( 'i', { class: 'dys-dot dys-ev-' + ev.kind + ' dys-ev-mode-' + ( ev.mode || 'delivery' ) } );
					} ) ) );
				}
				var tag = info.blocked ? t.blocked : ( info.closed ? t.closed : ( info.special || '' ) );
				var foot = h( 'div', { class: 'dys-day-foot' }, [ tag ? h( 'span', { class: 'dys-tag', text: tag } ) : null, blockBtn( key, '', info.blocked ) ] );
				cell.appendChild( foot );
				// Closed at checkout for a reason other than the shop's own block: why.
				( info.why || [] ).forEach( function ( why ) {
					cell.appendChild( h( 'div', { class: 'dys-day-why', text: why } ) );
				} );
				// Time windows blocked on this day: shown here too, with one click to unblock them all.
				var times = ( info.blockedSlots || [] ).length;
				if ( times && ! info.blocked && key >= C.today ) {
					cell.appendChild( h( 'div', { class: 'dys-day-foot dys-day-times' }, [
						h( 'span', { class: 'dys-tag', text: ( t.blockedTimes || '%d' ).replace( '%d', times ) } ),
						C.canBlock ? h( 'button', { type: 'button', class: 'dys-lock is-on', title: t.unblockTimes, onclick: function ( e ) {
							e.stopPropagation();
							ajax( 'dayslot_cal_block', { date: key, clear_slots: 1 }, 'POST' ).then( load ).catch( function ( er ) {
								window.alert( er.message );
							} );
						} }, [ h( 'span', { 'aria-hidden': 'true', text: '🔒' } ), h( 'span', { class: 'dys-lock-text', text: t.unblockTimes } ) ] ) : null
					] ) );
				}
				ext.forEach( function ( x ) {
					var more = x.dayFoot ? x.dayFoot( app, key, info ) : null;
					if ( more ) {
						cell.appendChild( more );
					}
				} );
				cell.addEventListener( 'click', function ( e ) {
					if ( e.target === cell || e.target === list ) {
						if ( window.innerWidth < 783 ) {
							setView( 'day', day );
						} else {
							emptyClick( key, '' );
						}
					}
				} );
				dropZone( cell, key, null );
				grid.appendChild( cell );
			} )( d );
		}
		return grid;
	}

	function emptyClick( key, time ) {
		ext.forEach( function ( x ) {
			if ( x.emptyClick ) {
				x.emptyClick( app, key, time );
			}
		} );
	}

	/* ---------- week / day ---------- */

	function lanes( evs ) {
		var timed = evs.filter( function ( e ) {
			return e.start;
		} );
		var ends = [];
		timed.forEach( function ( e ) {
			var s = mins( e.start );
			var en = e.end && mins( e.end ) > s ? mins( e.end ) : 24 * 60;
			var lane = 0;
			while ( ends[ lane ] !== undefined && ends[ lane ] > s ) {
				lane++;
			}
			ends[ lane ] = en;
			e._lane = lane;
			e._s = s;
			e._e = en;
		} );
		return Math.max( 1, ends.length );
	}

	function timeView( days ) {
		var from = C.hours[ 0 ];
		var to = C.hours[ 1 ];
		var wrap = h( 'div', { class: 'dys-tv dys-tv-' + days.length } );
		var head = h( 'div', { class: 'dys-tv-head' }, [ h( 'div', { class: 'dys-tv-gutter' } ) ] );
		var allday = h( 'div', { class: 'dys-tv-allday' }, [ h( 'div', { class: 'dys-tv-gutter', text: t.allDay } ) ] );
		var body = h( 'div', { class: 'dys-tv-body' } );
		var gutter = h( 'div', { class: 'dys-tv-gutter dys-tv-hours' } );
		for ( var hr = from; hr < to; hr++ ) {
			gutter.appendChild( h( 'div', { class: 'dys-tv-hour', style: 'height:' + HOUR + 'px', text: pad( hr ) + ':00' } ) );
		}
		body.appendChild( gutter );
		var anyAllDay = false;

		days.forEach( function ( day ) {
			var key = ymd( day );
			var info = app.data.days[ key ] || { count: 0 };
			var evs = eventsOn( key );
			head.appendChild( h( 'div', { class: 'dys-tv-dayhead ' + dayClasses( key, info ) }, [
				h( 'button', { type: 'button', class: 'dys-day-num', onclick: function () {
					setView( 'day', day );
				} }, [ C.daysShort[ day.getDay() ] + ' ' + day.getDate() ] ),
				h( 'span', { class: 'dys-day-count', text: count( info ) } ),
				blockBtn( key, '', info.blocked )
			] ) );
			var ad = h( 'div', { class: 'dys-tv-adcol' } );
			evs.filter( function ( e ) {
				return ! e.start;
			} ).forEach( function ( e ) {
				anyAllDay = true;
				ad.appendChild( chip( e ) );
			} );
			allday.appendChild( ad );

			var col = h( 'div', { class: 'dys-tv-col ' + dayClasses( key, info ), style: 'height:' + ( ( to - from ) * HOUR ) + 'px' } );
			var n = lanes( evs );
			evs.forEach( function ( e ) {
				if ( ! e.start ) {
					return;
				}
				var top = Math.max( 0, ( e._s - from * 60 ) / 60 * HOUR );
				var end = Math.min( ( to - from ) * HOUR, ( e._e - from * 60 ) / 60 * HOUR );
				var c = chip( e );
				c.style.top = top + 'px';
				c.style.height = Math.max( 26, end - top - 2 ) + 'px';
				c.style.left = ( e._lane / n * 100 ) + '%';
				c.style.width = ( 100 / n ) + '%';
				col.appendChild( c );
			} );
			col.addEventListener( 'click', function ( e ) {
				if ( e.target === col ) {
					var m = from * 60 + Math.floor( e.offsetY / HOUR * 4 ) * 15;
					emptyClick( key, hm( m ) );
				}
			} );
			dropZone( col, key, function ( e ) {
				var rect = col.getBoundingClientRect();
				return from * 60 + Math.max( 0, Math.round( ( e.clientY - rect.top ) / HOUR * 4 ) ) * 15;
			} );
			body.appendChild( col );
		} );
		wrap.appendChild( head );
		if ( anyAllDay ) {
			wrap.appendChild( allday );
		}
		wrap.appendChild( body );
		return wrap;
	}

	function windowsPanel( key ) {
		var info = app.data.days[ key ] || { slots: {}, blockedSlots: [] };
		var box = h( 'div', { class: 'dys-windows' }, [ h( 'h3', { text: t.windows } ) ] );
		( app.data.windows || [] ).forEach( function ( w ) {
			var used = ( info.slots || {} )[ w.slot ] || 0;
			var blocked = ( info.blockedSlots || [] ).indexOf( w.slot ) !== -1;
			box.appendChild( h( 'div', { class: 'dys-window' + ( blocked ? ' is-blocked' : '' ) + ( w.limit && used >= w.limit ? ' is-full' : '' ) }, [
				h( 'span', { class: 'dys-window-time', text: w.label || fmt( w.slot ) } ),
				h( 'span', { class: 'dys-window-count', text: w.limit ? used + '/' + w.limit : String( used ) } ),
				blockBtn( key, w.slot, blocked )
			] ) );
		} );
		return box;
	}

	/* ---------- render ---------- */

	function render() {
		app.el.innerHTML = '';
		app.el.appendChild( toolbar() );
		app.el.appendChild( legend() );
		var quick = quickPanel();
		if ( quick ) {
			app.el.appendChild( quick );
		}
		var main = h( 'div', { class: 'dys-cal-main dys-view-' + app.view } );
		if ( app.view === 'month' ) {
			main.appendChild( monthView() );
		} else if ( app.view === 'week' ) {
			var r = range();
			var days = [];
			for ( var d = r[ 0 ]; d <= r[ 1 ]; d = add( d, 1 ) ) {
				days.push( d );
			}
			main.appendChild( timeView( days ) );
		} else {
			var key = ymd( app.cursor );
			var evs = eventsOn( key );
			main.appendChild( h( 'div', { class: 'dys-dayview' }, [
				timeView( [ app.cursor ] ),
				h( 'div', { class: 'dys-dayside' }, [
					h( 'div', { class: 'dys-agenda' }, evs.length ? evs.map( function ( e ) {
						return chip( e );
					} ) : [ h( 'p', { class: 'dys-empty', text: t.noEvents } ) ] ),
					windowsPanel( key )
				] )
			] ) );
		}
		app.el.appendChild( main );
	}

	window.DayslotCal = {
		extend: function ( x ) {
			ext.push( x );
		},
		app: app,
		ajax: ajax,
		h: h,
		reload: function () {
			return load();
		}
	};

	function boot() {
		app.el = document.getElementById( 'dys-calendar-app' );
		if ( app.el ) {
			load();
		}
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		boot();
	}
} )();
