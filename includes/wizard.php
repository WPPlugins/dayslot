<?php
/**
 * Setup wizard and the "Quick start" checklist (admin only).
 *
 * The wizard writes the same settings as the tabs, through the same cleaning functions, and only the
 * fields shown in a step: a skipped step changes nothing, so it is safe to run again at any time.
 * Add-ons add steps with the "dayslot_wizard_steps" filter and checklist items with "dayslot_setup_checklist".
 */

defined( 'ABSPATH' ) || exit;

// --------------------------------------------------------------------------
// Steps
// --------------------------------------------------------------------------

/**
 * Wizard steps: id => array( title, render( $settings ), save( $post ) → settings changes ).
 */
function dayslot_wizard_steps() {
	$steps = array(
		'days'     => array(
			'title'  => __( 'Days and limits', 'dayslot' ),
			'render' => 'dayslot_wizard_days',
			'save'   => 'dayslot_wizard_save_days',
		),
		'delivery' => array(
			'title'  => __( 'Delivery times and prices', 'dayslot' ),
			'render' => 'dayslot_wizard_delivery',
			'save'   => 'dayslot_wizard_save_delivery',
		),
		'pickup'   => array(
			'title'  => __( 'Pickup', 'dayslot' ),
			'render' => 'dayslot_wizard_pickup',
			'save'   => 'dayslot_wizard_save_pickup',
		),
		'look'     => array(
			'title'  => __( 'Place and look', 'dayslot' ),
			'render' => 'dayslot_wizard_look',
			'save'   => 'dayslot_wizard_save_look',
		),
		'done'     => array(
			'title'  => __( 'Ready', 'dayslot' ),
			'render' => 'dayslot_wizard_done',
			'save'   => null,
		),
	);
	return apply_filters( 'dayslot_wizard_steps', $steps );
}

/**
 * Step "Pickup" (Pro adds the opening hours: action dayslot_wizard_pickup_rows).
 */
function dayslot_wizard_pickup( $s ) {
	?>
	<p><label><input type="checkbox" name="pickup_enabled" value="1" <?php checked( 'yes', $s['pickup_enabled'] ); ?>> <strong><?php esc_html_e( 'Customers can also pick up the order themselves (free)', 'dayslot' ); ?></strong></label></p>
	<table class="form-table" role="presentation">
		<tr>
			<th scope="row"><label for="dys_wz_addr"><?php esc_html_e( 'Pickup address', 'dayslot' ); ?></label></th>
			<td><input type="text" id="dys_wz_addr" class="regular-text" name="pickup_address" value="<?php echo esc_attr( $s['pickup_address'] ); ?>" placeholder="<?php esc_attr_e( 'e.g. 1 Main Street, City', 'dayslot' ); ?>"><p class="description"><?php esc_html_e( 'Customers see it on the pickup button and in their e-mail.', 'dayslot' ); ?></p></td>
		</tr>
		<?php do_action( 'dayslot_wizard_pickup_rows', $s ); ?>
	</table>
	<?php
}

/**
 * Save "Pickup".
 */
function dayslot_wizard_save_pickup( $post ) {
	$changes = array(
		'pickup_enabled' => ! empty( $post['pickup_enabled'] ) ? 'yes' : 'no',
		'pickup_address' => isset( $post['pickup_address'] ) ? sanitize_text_field( $post['pickup_address'] ) : '',
	);
	return apply_filters( 'dayslot_wizard_save_pickup', $changes, $post );
}

/**
 * Put steps after a given step (for add-ons).
 */
function dayslot_wizard_insert_after( $steps, $after, $added ) {
	$out = array();
	foreach ( $steps as $id => $step ) {
		$out[ $id ] = $step;
		if ( $id === $after ) {
			$out = array_merge( $out, $added );
		}
	}
	return $out + $added;
}

/**
 * Wizard page URL (optionally a step).
 */
function dayslot_wizard_url( $step = '' ) {
	return admin_url( 'admin.php?page=dayslot-wizard' . ( $step ? '&step=' . $step : '' ) );
}

add_action(
	'admin_menu',
	function () {
		add_submenu_page( 'dayslot', __( 'Setup wizard', 'dayslot' ), __( 'Setup wizard', 'dayslot' ), 'manage_woocommerce', 'dayslot-wizard', 'dayslot_render_wizard' );
	},
	20
);

// First activation on a fresh site: open the wizard once (not on bulk activation, not on updates).
add_action(
	'admin_init',
	function () {
		if ( ! get_transient( 'dayslot_wizard_redirect' ) || ! current_user_can( 'manage_woocommerce' ) || wp_doing_ajax() ) {
			return;
		}
		delete_transient( 'dayslot_wizard_redirect' );
		if ( isset( $_GET['activate-multi'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only check of WordPress's own flag.
			return;
		}
		wp_safe_redirect( dayslot_wizard_url() );
		exit;
	}
);

// --------------------------------------------------------------------------
// Saving a step
// --------------------------------------------------------------------------

add_action(
	'admin_post_dayslot_wizard',
	function () {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'dayslot' ) );
		}
		check_admin_referer( 'dayslot_wizard' );
		$steps = dayslot_wizard_steps();
		$step  = isset( $_POST['step'] ) ? sanitize_key( wp_unslash( $_POST['step'] ) ) : '';
		if ( isset( $steps[ $step ] ) && is_callable( $steps[ $step ]['save'] ) ) {
			// Wizard fields are plain text, numbers and keys: clean everything first; each step checks its own values again.
			$posted  = map_deep( wp_unslash( $_POST ), 'sanitize_text_field' );
			$changes = call_user_func( $steps[ $step ]['save'], $posted );
			if ( is_array( $changes ) && $changes ) {
				dayslot_update_settings( $changes );
			}
		}
		$ids  = array_keys( $steps );
		$next = $ids[ min( count( $ids ) - 1, (int) array_search( $step, $ids, true ) + 1 ) ];
		if ( 'done' === $next ) {
			update_option( 'dayslot_wizard', 'done', false );
		}
		wp_safe_redirect( dayslot_wizard_url( $next ) );
		exit;
	}
);

/**
 * Step "Days and limits": working days, preparation days, booking ahead, deliveries per day.
 */
function dayslot_wizard_save_days( $post ) {
	$open   = isset( $post['open'] ) ? array_map( 'absint', (array) $post['open'] ) : array();
	$closed = array_values( array_diff( range( 0, 6 ), $open ) );
	$min    = isset( $post['min_days'] ) ? absint( $post['min_days'] ) : 0;
	$max    = isset( $post['max_days'] ) ? min( 730, max( 1, absint( $post['max_days'] ) ) ) : 365;
	return array(
		'closed_weekdays' => $closed,
		'min_days'        => $min,
		'max_days'        => max( $min, $max ),
		'max_per_day'     => isset( $post['max_per_day'] ) ? absint( $post['max_per_day'] ) : 0,
	);
}

/**
 * Step "Delivery times and prices": on/off, hours and prices of the existing kinds; the rest is kept.
 */
function dayslot_wizard_save_delivery( $post ) {
	$rows = array();
	$sent = isset( $post['v'] ) ? (array) $post['v'] : array();
	foreach ( dayslot_variants( true ) as $v ) {
		$in     = isset( $sent[ $v['id'] ] ) && is_array( $sent[ $v['id'] ] ) ? $sent[ $v['id'] ] : array();
		$rows[] = array(
			'id'            => $v['id'],
			'type'          => $v['type'],
			'label'         => $v['label'],
			'note'          => $v['note'],
			'from'          => isset( $in['from'] ) ? $in['from'] : $v['from'],
			'to'            => isset( $in['to'] ) ? $in['to'] : $v['to'],
			'every'         => 'interval' === $v['type'] ? $v['length'] : $v['step'],
			'limit'         => $v['limit'],
			'price_weekday' => isset( $in['price_weekday'] ) ? $in['price_weekday'] : $v['price_weekday'],
			'price_sunday'  => isset( $in['price_sunday'] ) ? $in['price_sunday'] : $v['price_sunday'],
			'price_holiday' => $v['price_holiday'],
			'off_days'      => $v['off_days'],
			'enabled'       => ! empty( $in['enabled'] ),
		);
	}
	return array(
		'variants'        => dayslot_sanitize_variants( $rows ),
		'holiday_country' => ! empty( $post['pl_holidays'] ) ? 'PL' : '',
	);
}

/**
 * Step "Place and look": placement and a ready-made look.
 */
function dayslot_wizard_save_look( $post ) {
	$changes = array();
	if ( isset( $post['placement'] ) && in_array( $post['placement'], array( 'before_address', 'after_address', 'before_notes', 'after_notes' ), true ) ) {
		$changes['placement'] = $post['placement'];
	}
	$presets = dayslot_style_presets();
	$preset  = isset( $post['preset'] ) ? sanitize_key( $post['preset'] ) : '';
	if ( 'theme' === $preset ) {
		$changes['style'] = dayslot_style_defaults();
	} elseif ( isset( $presets[ $preset ] ) ) {
		$changes['style'] = dayslot_sanitize_style( array_merge( dayslot_style_defaults(), $presets[ $preset ], array( 'preset' => $preset ) ) );
	}
	return apply_filters( 'dayslot_wizard_save_look', $changes, $post );
}

// --------------------------------------------------------------------------
// Page
// --------------------------------------------------------------------------

/**
 * The wizard page.
 */
function dayslot_render_wizard() {
	if ( ! current_user_can( 'manage_woocommerce' ) ) {
		return;
	}
	$steps = dayslot_wizard_steps();
	$ids   = array_keys( $steps );
	$step  = isset( $_GET['step'] ) && isset( $steps[ sanitize_key( wp_unslash( $_GET['step'] ) ) ] ) ? sanitize_key( wp_unslash( $_GET['step'] ) ) : $ids[0]; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
	$pos   = (int) array_search( $step, $ids, true );
	$s     = dayslot_get_settings();
	?>
	<div class="wrap dayslot-wizard">
		<h1><?php esc_html_e( 'Setup wizard', 'dayslot' ); ?></h1>
		<p class="dys-wz-lead"><?php esc_html_e( 'A few short steps and your shop takes delivery dates. Everything can be changed later in the settings; a skipped step changes nothing.', 'dayslot' ); ?></p>
		<ol class="dys-wz-steps">
			<?php foreach ( $ids as $i => $id ) : ?>
				<li class="<?php echo esc_attr( $i < $pos ? 'is-done' : ( $i === $pos ? 'is-current' : '' ) ); ?>"<?php echo $i === $pos ? ' aria-current="step"' : ''; ?>>
					<a href="<?php echo esc_url( dayslot_wizard_url( $id ) ); ?>"><span class="dys-wz-no"><?php echo esc_html( $i + 1 ); ?></span> <?php echo esc_html( $steps[ $id ]['title'] ); ?></a>
				</li>
			<?php endforeach; ?>
		</ol>
		<div class="dys-wz-card">
			<?php if ( is_callable( $steps[ $step ]['save'] ) ) : ?>
				<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
					<input type="hidden" name="action" value="dayslot_wizard">
					<input type="hidden" name="step" value="<?php echo esc_attr( $step ); ?>">
					<?php wp_nonce_field( 'dayslot_wizard' ); ?>
					<h2>
						<?php
						/* translators: 1: step number, 2: number of steps, 3: step title */
						printf( esc_html__( 'Step %1$d of %2$d: %3$s', 'dayslot' ), (int) $pos + 1, count( $ids ), esc_html( $steps[ $step ]['title'] ) );
						?>
					</h2>
					<?php call_user_func( $steps[ $step ]['render'], $s ); ?>
					<p class="dys-wz-actions">
						<?php if ( $pos > 0 ) : ?>
							<a class="button" href="<?php echo esc_url( dayslot_wizard_url( $ids[ $pos - 1 ] ) ); ?>">← <?php esc_html_e( 'Back', 'dayslot' ); ?></a>
						<?php endif; ?>
						<a class="button-link dys-wz-skip" href="<?php echo esc_url( dayslot_wizard_url( $ids[ $pos + 1 ] ) ); ?>"><?php esc_html_e( 'Skip this step', 'dayslot' ); ?></a>
						<button type="submit" class="button button-primary button-hero"><?php esc_html_e( 'Save and continue', 'dayslot' ); ?> →</button>
					</p>
				</form>
			<?php else : ?>
				<?php call_user_func( $steps[ $step ]['render'], $s ); ?>
			<?php endif; ?>
		</div>
	</div>
	<?php
}

/**
 * Step "Days and limits".
 */
function dayslot_wizard_days( $s ) {
	$closed = array_map( 'intval', (array) $s['closed_weekdays'] );
	?>
	<p><strong><?php esc_html_e( 'On which days do you deliver?', 'dayslot' ); ?></strong></p>
	<div class="dys-wz-days">
		<?php foreach ( dayslot_weekday_names() as $num => $name ) : ?>
			<label><input type="checkbox" name="open[]" value="<?php echo esc_attr( $num ); ?>" <?php checked( ! in_array( (int) $num, $closed, true ) ); ?>> <?php echo esc_html( $name ); ?></label>
		<?php endforeach; ?>
	</div>
	<table class="form-table" role="presentation">
		<tr>
			<th scope="row"><label for="dayslot_wz_min"><?php esc_html_e( 'How many days do you need to prepare an order?', 'dayslot' ); ?></label></th>
			<td><input type="number" min="0" id="dayslot_wz_min" name="min_days" class="small-text" value="<?php echo esc_attr( $s['min_days'] ); ?>"> <?php esc_html_e( 'days', 'dayslot' ); ?><p class="description"><?php esc_html_e( '0 = orders for today, 1 = from tomorrow, 2 = from the day after tomorrow.', 'dayslot' ); ?></p></td>
		</tr>
		<tr>
			<th scope="row"><label for="dayslot_wz_max"><?php esc_html_e( 'How far ahead can customers book?', 'dayslot' ); ?></label></th>
			<td><input type="number" min="1" id="dayslot_wz_max" name="max_days" class="small-text" value="<?php echo esc_attr( $s['max_days'] ); ?>"> <?php esc_html_e( 'days', 'dayslot' ); ?></td>
		</tr>
		<tr>
			<th scope="row"><label for="dayslot_wz_day"><?php esc_html_e( 'How many deliveries can you do in one day?', 'dayslot' ); ?></label></th>
			<td><input type="number" min="0" id="dayslot_wz_day" name="max_per_day" class="small-text" value="<?php echo esc_attr( $s['max_per_day'] ); ?>"><p class="description"><?php esc_html_e( 'When a day is full, customers can\'t choose it. 0 = no limit.', 'dayslot' ); ?></p></td>
		</tr>
	</table>
	<?php
}

/**
 * Step "Delivery times and prices".
 */
function dayslot_wizard_delivery( $s ) {
	$help = array(
		'interval' => __( 'The customer picks a time window, e.g. 10:00–12:00.', 'dayslot' ),
		'exact'    => __( 'The customer picks an exact time, e.g. 14:15.', 'dayslot' ),
		'night'    => __( 'An exact time over midnight, e.g. 02:15 — for surprises at night.', 'dayslot' ),
	);
	$cur  = get_woocommerce_currency_symbol();
	?>
	<p><strong><?php esc_html_e( 'Which kinds of delivery do you offer, and what do they cost?', 'dayslot' ); ?></strong> <?php esc_html_e( 'The price becomes the shipping cost of the order. Lengths of time windows, steps and limits are in the settings (Delivery options & prices).', 'dayslot' ); ?></p>
	<div class="dys-wz-kinds">
		<?php foreach ( dayslot_variants( true ) as $v ) : ?>
			<?php $i = $v['id']; ?>
			<div class="dys-wz-kind">
				<label><input type="checkbox" name="v[<?php echo esc_attr( $i ); ?>][enabled]" value="1" <?php checked( 'yes', $v['enabled'] ); ?>> <?php echo esc_html( $v['label'] ); ?></label>
				<p class="dys-wz-help"><?php echo esc_html( isset( $help[ $v['type'] ] ) ? $help[ $v['type'] ] : '' ); ?></p>
				<div class="dys-wz-row">
					<label><?php esc_html_e( 'From', 'dayslot' ); ?><input type="time" name="v[<?php echo esc_attr( $i ); ?>][from]" value="<?php echo esc_attr( $v['from'] ); ?>"></label>
					<label><?php esc_html_e( 'To', 'dayslot' ); ?><input type="time" name="v[<?php echo esc_attr( $i ); ?>][to]" value="<?php echo esc_attr( $v['to'] ); ?>"></label>
					<?php /* translators: %s: currency symbol */ ?>
					<label><?php printf( esc_html__( 'Price Mon–Sat (%s)', 'dayslot' ), esc_html( $cur ) ); ?><input type="number" min="0" step="0.01" name="v[<?php echo esc_attr( $i ); ?>][price_weekday]" value="<?php echo esc_attr( $v['price_weekday'] ); ?>"></label>
					<?php /* translators: %s: currency symbol */ ?>
					<label><?php printf( esc_html__( 'Price Sunday (%s)', 'dayslot' ), esc_html( $cur ) ); ?><input type="number" min="0" step="0.01" name="v[<?php echo esc_attr( $i ); ?>][price_sunday]" value="<?php echo esc_attr( $v['price_sunday'] ); ?>"></label>
				</div>
			</div>
		<?php endforeach; ?>
	</div>
	<p><label><input type="checkbox" name="pl_holidays" value="1" <?php checked( 'PL', $s['holiday_country'] ); ?>> <?php esc_html_e( 'Public holidays in Poland count as Sundays (price and limits)', 'dayslot' ); ?></label></p>
	<?php
}

/**
 * Step "Place and look".
 */
function dayslot_wizard_look( $s ) {
	$style = dayslot_style_settings();
	?>
	<p><strong><?php esc_html_e( 'Where should the delivery box appear on the checkout?', 'dayslot' ); ?></strong></p>
	<div class="dys-wz-choices">
		<?php
		foreach ( array(
			'after_address'  => __( 'After the address (recommended)', 'dayslot' ),
			'before_address' => __( 'Before the address', 'dayslot' ),
			'before_notes'   => __( 'Before the order notes', 'dayslot' ),
			'after_notes'    => __( 'After the order notes', 'dayslot' ),
		) as $value => $label ) :
			?>
			<label><input type="radio" name="placement" value="<?php echo esc_attr( $value ); ?>" <?php checked( $value, $s['placement'] ); ?>> <?php echo esc_html( $label ); ?></label>
		<?php endforeach; ?>
	</div>
	<p class="description"><?php esc_html_e( 'With Elementor, FunnelKit or another checkout builder the box finds its place by itself; it can also be placed exactly with a block, a widget or a shortcode.', 'dayslot' ); ?></p>
	<p><strong><?php esc_html_e( 'Look', 'dayslot' ); ?></strong></p>
	<div class="dys-wz-choices">
		<label><input type="radio" name="preset" value="theme" <?php checked( '', (string) $style['preset'] ); ?>> <?php esc_html_e( 'Like my theme (colours of the site)', 'dayslot' ); ?></label>
		<?php foreach ( dayslot_style_presets() as $id => $p ) : ?>
			<label><input type="radio" name="preset" value="<?php echo esc_attr( $id ); ?>" <?php checked( $id, (string) $style['preset'] ); ?>> <span class="dys-wz-swatch" style="background:<?php echo esc_attr( $p['primary'] ); ?>"></span> <?php echo esc_html( $p['label'] ); ?></label>
		<?php endforeach; ?>
	</div>
	<p class="description"><?php esc_html_e( 'Colours, corners and sizes one by one, with a live preview: Settings → Appearance.', 'dayslot' ); ?></p>
	<?php
	do_action( 'dayslot_wizard_look_fields', $s );
}

/**
 * Last step: the checklist and a test order.
 */
function dayslot_wizard_done( $s ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- all steps get the settings.
	update_option( 'dayslot_wizard', 'done', false );
	?>
	<h2><?php esc_html_e( 'Ready! Here is what is set up', 'dayslot' ); ?></h2>
	<?php dayslot_render_checklist( false ); ?>
	<p><strong><?php esc_html_e( 'Last step: place a test order', 'dayslot' ); ?></strong> — <?php esc_html_e( 'add any product to the cart and go to the checkout as a customer would. Then you\'ll see the order in the delivery calendar.', 'dayslot' ); ?></p>
	<p class="dys-wz-actions">
		<a class="button" href="<?php echo esc_url( admin_url( 'admin.php?page=dayslot-settings' ) ); ?>"><?php esc_html_e( 'Go to the settings', 'dayslot' ); ?></a>
		<a class="button button-primary button-hero" href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>" target="_blank" rel="noopener"><?php esc_html_e( 'Open the shop and test', 'dayslot' ); ?> ↗</a>
	</p>
	<?php
}

// --------------------------------------------------------------------------
// Quick start checklist
// --------------------------------------------------------------------------

/**
 * Has any order a delivery date yet? One small read on the order meta table.
 */
function dayslot_any_dated_order() {
	global $wpdb;
	$hpos  = class_exists( \Automattic\WooCommerce\Utilities\OrderUtil::class ) && \Automattic\WooCommerce\Utilities\OrderUtil::custom_orders_table_usage_is_enabled();
	$table = $hpos ? $wpdb->prefix . 'wc_orders_meta' : $wpdb->postmeta;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- admin settings page only.
	return (bool) $wpdb->get_var( $wpdb->prepare( 'SELECT 1 FROM %i WHERE meta_key = %s LIMIT 1', $table, DAYSLOT_META ) );
}

/**
 * Is our shipping method in a WooCommerce shipping zone?
 */
function dayslot_method_in_a_zone() {
	if ( ! class_exists( 'WC_Shipping_Zones' ) ) {
		return false;
	}
	$zones   = WC_Shipping_Zones::get_zones();
	$zones[] = array( 'shipping_methods' => ( new WC_Shipping_Zone( 0 ) )->get_shipping_methods( true ) );
	foreach ( $zones as $zone ) {
		foreach ( (array) $zone['shipping_methods'] as $method ) {
			if ( 'dayslot_delivery' === $method->id && 'yes' === $method->enabled ) {
				return true;
			}
		}
	}
	return false;
}

/**
 * What is set up: array of array( label, ok, fix_url, fix_label, optional ).
 */
function dayslot_setup_checklist() {
	$s     = dayslot_get_settings();
	$items = array();
	if ( dayslot_feature_on( 'shipping' ) ) {
		$items['shipping'] = array(
			'label'     => __( 'The "Delivery by date" method is in a WooCommerce shipping zone', 'dayslot' ),
			'ok'        => dayslot_method_in_a_zone(),
			'fix_url'   => admin_url( 'admin.php?page=wc-settings&tab=shipping' ),
			'fix_label' => __( 'Add it in WooCommerce → Shipping', 'dayslot' ),
		);
	}
	$items['days'] = array(
		'label'     => __( 'Working days are set', 'dayslot' ),
		'ok'        => count( (array) $s['closed_weekdays'] ) < 7,
		'fix_url'   => dayslot_wizard_url( 'days' ),
		'fix_label' => __( 'Choose the days', 'dayslot' ),
	);
	if ( dayslot_feature_on( 'times' ) ) {
		$on             = array_filter(
			dayslot_variants( true ),
			function ( $v ) {
				return 'yes' === $v['enabled'];
			}
		);
		$items['kinds'] = array(
			'label'     => __( 'At least one kind of delivery with a price', 'dayslot' ),
			'ok'        => (bool) $on,
			'fix_url'   => dayslot_wizard_url( 'delivery' ),
			'fix_label' => __( 'Set times and prices', 'dayslot' ),
		);
	}
	if ( 'yes' === $s['pickup_enabled'] ) {
		$items['pickup'] = array(
			'label'     => __( 'Pickup address is filled in', 'dayslot' ),
			'ok'        => '' !== trim( (string) $s['pickup_address'] ),
			'fix_url'   => dayslot_wizard_url( 'pickup' ),
			'fix_label' => __( 'Fill in the address', 'dayslot' ),
		);
	}
	$items['checkout'] = array(
		'label'     => __( 'The shop has a checkout page', 'dayslot' ),
		'ok'        => wc_get_page_id( 'checkout' ) > 0,
		'fix_url'   => admin_url( 'admin.php?page=wc-settings&tab=advanced' ),
		'fix_label' => __( 'Choose it in WooCommerce → Advanced', 'dayslot' ),
	);
	$items['order']    = array(
		'label'     => __( 'A first order with a delivery date (a test order is enough)', 'dayslot' ),
		'ok'        => dayslot_any_dated_order(),
		'fix_url'   => wc_get_page_permalink( 'shop' ),
		'fix_label' => __( 'Open the shop and test', 'dayslot' ),
		'optional'  => true,
	);
	return apply_filters( 'dayslot_setup_checklist', $items );
}

/**
 * The checklist; $box = true wraps it in a collapsible "Quick start" box for the settings page.
 */
function dayslot_render_checklist( $box = true ) {
	$items    = dayslot_setup_checklist();
	$required = array_filter(
		$items,
		function ( $i ) {
			return empty( $i['optional'] );
		}
	);
	$ok       = count(
		array_filter(
			$items,
			function ( $i ) {
				return $i['ok'];
			}
		)
	);
	$all_req  = ! array_filter(
		$required,
		function ( $i ) {
			return ! $i['ok'];
		}
	);
	if ( $box ) {
		echo '<details class="dys-quick"' . ( $all_req ? '' : ' open' ) . '><summary>';
		/* translators: 1: items done, 2: all items */
		echo esc_html( sprintf( __( 'Quick start: %1$d of %2$d done', 'dayslot' ), $ok, count( $items ) ) );
		echo '</summary>';
	}
	echo '<ul class="dys-check">';
	foreach ( $items as $id => $item ) {
		$class = ( $item['ok'] ? 'is-ok' : '' ) . ( empty( $item['optional'] ) ? '' : ' is-optional' );
		echo '<li class="' . esc_attr( trim( $class ) ) . '" data-item="' . esc_attr( $id ) . '"><span class="dys-ck-mark" aria-hidden="true">' . ( $item['ok'] ? '✓' : ( empty( $item['optional'] ) ? '!' : '·' ) ) . '</span>';
		echo '<span class="dys-ck-label">' . esc_html( $item['label'] ) . ( $item['ok'] ? '' : '<span class="screen-reader-text"> — ' . esc_html__( 'not done yet', 'dayslot' ) . '</span>' ) . '</span>';
		if ( ! empty( $item['fix_url'] ) ) {
			echo '<a class="dys-ck-fix" href="' . esc_url( $item['fix_url'] ) . '">' . esc_html( $item['fix_label'] ) . ' →</a>';
		}
		echo '</li>';
	}
	echo '</ul>';
	if ( $box ) {
		echo '<p><a class="button" href="' . esc_url( dayslot_wizard_url() ) . '">' . esc_html__( 'Run the setup wizard', 'dayslot' ) . '</a></p></details>';
	}
}
