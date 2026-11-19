<?php

/**
 * Plugin Name:       Dayslot – Delivery Date, Time Slots & Pickup for WooCommerce
 * Plugin URI:        https://creonix.pl/
 * Description:       Customers choose delivery or pickup, a date and a time at checkout (classic and block). Prices per time option and day type, daily and per-window limits, holidays and an order calendar with Google / Apple calendar sync.
 * Version:           1.1.25
 * Author:            Creonix
 * Author URI:        https://creonix.pl
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * WC requires at least: 8.0
 * Requires Plugins:  woocommerce
 * Text Domain:       dayslot
 * Domain Path:       /languages
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 *
 */
defined( 'ABSPATH' ) || exit;
// A copy of Dayslot older than 1.1.3 (its Freemius function was "day_fs") is active as well (e.g. the free and the
// Pro version installed side by side during an update): let that one run and switch it off in Plugins.
if ( function_exists( 'day_fs' ) && !function_exists( 'dayslot_fs' ) ) {
    return;
}
if ( function_exists( 'dayslot_fs' ) ) {
    dayslot_fs()->set_basename( false, __FILE__ );
} else {
    if ( !function_exists( 'dayslot_fs' ) ) {
        /**
         * Freemius: licenses, the free trial and updates.
         */
        function dayslot_fs() {
            global $dayslot_fs;
            if ( !isset( $dayslot_fs ) ) {
                // Include Freemius SDK.
                require_once dirname( __FILE__ ) . '/vendor/freemius/start.php';
                $dayslot_fs = fs_dynamic_init( array(
                    'id'               => '42494',
                    'slug'             => 'dayslot',
                    'type'             => 'plugin',
                    'public_key'       => 'pk_652be128c9bd9461630a709e0b4cd',
                    'is_premium'       => false,
                    'premium_suffix'   => 'Pro',
                    'has_addons'       => false,
                    'has_paid_plans'   => true,
                    'is_org_compliant' => true,
                    'trial'            => array(
                        'days'               => 14,
                        'is_require_payment' => false,
                    ),
                    'menu'             => array(
                        'slug'       => 'dayslot-settings',
                        'parent'     => array(
                            'slug' => 'dayslot',
                        ),
                        'first-path' => 'admin.php?page=dayslot-wizard',
                        'support'    => false,
                        'contact'    => false,
                    ),
                    'is_live'          => true,
                ) );
            }
            return $dayslot_fs;
        }

        // Init Freemius.
        dayslot_fs();
        // No trial promotion notices across the dashboard: the trial is offered only on the plugin's own Pro tabs.
        dayslot_fs()->add_filter( 'show_trial', '__return_false' );
        // After activation Dayslot opens its own setup wizard (includes/plugin.php), not the Freemius license page.
        dayslot_fs()->add_filter( 'redirect_on_activation', '__return_false' );
        // Our logo on the Freemius screens (not the default plug picture).
        dayslot_fs()->add_filter( 'plugin_icon', function () {
            return dirname( __FILE__ ) . '/assets/dayslot-icon.png';
        } );
        // Signal that SDK was initiated.
        do_action( 'dayslot_fs_loaded' );
    }
    define( 'DAYSLOT_VERSION', '1.1.25' );
    define( 'DAYSLOT_FILE', __FILE__ );
    define( 'DAYSLOT_DIR', plugin_dir_path( __FILE__ ) );
    define( 'DAYSLOT_URL', plugin_dir_url( __FILE__ ) );
    require_once DAYSLOT_DIR . 'includes/plugin.php';
}