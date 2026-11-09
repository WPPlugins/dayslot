<?php
/**
 * Page caches (LiteSpeed Cache, WP Rocket, W3 Total Cache, WP Super Cache, Breeze, SiteGround Optimizer):
 * pages where customers pick a date are never cached, and cached pages are purged when the shop changes what can be
 * booked (a day blocked or unblocked in the calendar, working days, limits, holidays, delivery kinds), so lines like
 * "Delivery possible from …" and availability calendars don't show old dates.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Ask the page cache plugins not to cache the current page.
 */
function dayslot_no_page_cache() {
	if ( ! defined( 'DONOTCACHEPAGE' ) ) {
		define( 'DONOTCACHEPAGE', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- the constant cache plugins read.
	}
	do_action( 'litespeed_control_set_nocache', 'Dayslot: live delivery dates' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- LiteSpeed Cache's own hook.
}
add_action( 'dayslot_enqueue_picker', 'dayslot_no_page_cache' );

/**
 * Purge the whole page cache of the plugins we know (each only when it is active).
 */
function dayslot_flush_page_caches() {
	// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- the cache plugins' own hooks.
	do_action( 'litespeed_purge_all', 'Dayslot: delivery dates changed' );
	do_action( 'breeze_clear_all_cache' );
	// phpcs:enable
	if ( function_exists( 'rocket_clean_domain' ) ) {
		rocket_clean_domain();
	}
	if ( function_exists( 'w3tc_flush_all' ) ) {
		w3tc_flush_all();
	}
	if ( function_exists( 'wp_cache_clear_cache' ) ) {
		wp_cache_clear_cache();
	}
	if ( function_exists( 'sg_cachepress_purge_cache' ) ) {
		sg_cachepress_purge_cache();
	}
	do_action( 'dayslot_page_caches_flushed' );
}

// Settings that change which days and times can be booked.
add_action(
	'update_option_dayslot_settings',
	function ( $before, $after ) {
		$keys = array( 'blocked_dates', 'blocked_slots', 'quick_blocks', 'closed_weekdays', 'min_days', 'max_days', 'max_per_day', 'holidays', 'holiday_country', 'variants', 'slot_prep_minutes' );
		foreach ( $keys as $key ) {
			$a = is_array( $before ) && isset( $before[ $key ] ) ? $before[ $key ] : null;
			$b = is_array( $after ) && isset( $after[ $key ] ) ? $after[ $key ] : null;
			if ( $a !== $b ) {
				dayslot_flush_page_caches();
				return;
			}
		}
	},
	10,
	2
);
