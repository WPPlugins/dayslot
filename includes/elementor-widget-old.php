<?php
/**
 * The Elementor widget under its old name (Event Date Calendar).
 */

defined( 'ABSPATH' ) || exit;

/**
 * The same widget under its old name, so pages built before the rename keep it. Hidden from the panel.
 */
class DAYSLOT_Elementor_Widget_Old extends DAYSLOT_Elementor_Widget {

	public function get_name() {
		return 'edc-checkout-field';
	}

	protected function control_prefix() {
		return 'edc_';
	}

	public function show_in_panel() {
		return false;
	}
}
