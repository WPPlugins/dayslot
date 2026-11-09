<?php
/**
 * A Dayslot e-mail as a WooCommerce e-mail: it is listed in WooCommerce → Settings → Emails (when switched on),
 * is sent the WooCommerce way (sender, headers, mail logging and SMTP plugins) and keeps the Dayslot look.
 */

defined( 'ABSPATH' ) || exit;

class Dayslot_WC_Email extends WC_Email {

	/**
	 * The Dayslot e-mail id (date_change, reminder, …).
	 *
	 * @var string
	 */
	public $dayslot_id = '';

	/**
	 * The composed e-mail while it is being sent: subject, heading, body, html.
	 *
	 * @var array|null
	 */
	protected $dayslot_mail = null;

	public function __construct( $dayslot_id, $mail ) {
		$this->dayslot_id     = $dayslot_id;
		$this->id             = 'dayslot_' . $dayslot_id;
		$this->title          = 'Dayslot: ' . $mail['title'];
		$this->customer_email = 'shop' !== $mail['to'];
		$this->description    = isset( $mail['when'] ) ? $mail['when'] : '';
		$this->template_html  = '';
		$this->template_plain = '';
		$this->placeholders   = array();
		parent::__construct();
		// Our e-mails are HTML; the texts and look are set on the Dayslot side.
		$this->email_type = 'html';
		$this->enabled    = dayslot_email_enabled( $dayslot_id ) ? 'yes' : 'no';
		if ( ! $this->customer_email ) {
			$this->recipient = $this->get_option( 'recipient', get_option( 'admin_email' ) );
		}
	}

	public function init_form_fields() {
		$mail   = dayslot_emails()[ $this->dayslot_id ];
		$fields = array(
			'enabled' => array(
				'title'   => __( 'Enable/Disable', 'dayslot' ),
				'type'    => 'checkbox',
				'label'   => __( 'Send this e-mail', 'dayslot' ),
				'default' => 'yes',
			),
		);
		if ( 'shop' === $mail['to'] ) {
			$fields['recipient'] = array(
				'title'       => __( 'Recipient(s)', 'dayslot' ),
				'type'        => 'text',
				/* translators: %s: admin e-mail */
				'description' => sprintf( __( 'E-mail addresses separated by commas. Empty = %s.', 'dayslot' ), esc_html( get_option( 'admin_email' ) ) ),
				'placeholder' => get_option( 'admin_email' ),
				'default'     => '',
			);
		}
		foreach ( dayslot_email_timing( $this->dayslot_id ) as $key => $field ) {
			$fields[ $key ] = array(
				'title'             => $field[0],
				'type'              => 'number',
				'default'           => dayslot_get_settings()[ $key ],
				'custom_attributes' => array(
					'min' => $field[1],
					'max' => $field[2],
				),
			);
		}
		$fields['dayslot_texts'] = array(
			'title'       => __( 'Texts and look', 'dayslot' ),
			'type'        => 'title',
			'description' => __( 'The subject, text, contents and design of this e-mail are set in Delivery calendar → Settings → E-mails.', 'dayslot' ),
		);
		$this->form_fields       = $fields;
	}

	/**
	 * The form shows the Dayslot values (on/off and times live in the Dayslot settings).
	 */
	public function get_option( $key, $empty_value = null ) {
		if ( 'enabled' === $key ) {
			return dayslot_email_enabled( $this->dayslot_id ) ? 'yes' : 'no';
		}
		if ( isset( dayslot_email_timing( $this->dayslot_id )[ $key ] ) ) {
			return (string) dayslot_get_settings()[ $key ];
		}
		return parent::get_option( $key, $empty_value );
	}

	/**
	 * Saving in WooCommerce saves on the Dayslot side too.
	 */
	public function process_admin_options() {
		$saved = parent::process_admin_options();
		$data  = $this->get_post_data();
		dayslot_email_set_enabled( $this->dayslot_id, ! empty( $data[ $this->get_field_key( 'enabled' ) ] ) );
		$changes = array();
		foreach ( dayslot_email_timing( $this->dayslot_id ) as $key => $field ) {
			$name = $this->get_field_key( $key );
			if ( isset( $data[ $name ] ) ) {
				$changes[ $key ] = min( $field[2], max( $field[1], absint( $data[ $name ] ) ) );
			}
		}
		if ( $changes ) {
			dayslot_update_settings( $changes );
		}
		return $saved;
	}

	public function is_enabled() {
		return (bool) apply_filters( 'woocommerce_email_enabled_' . $this->id, dayslot_email_enabled( $this->dayslot_id ), $this->object, $this ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- WooCommerce's own filter for every e-mail.
	}

	/**
	 * The e-mail as it goes out (while sending), or for the order WooCommerce previews it with.
	 */
	protected function dayslot_mail() {
		if ( $this->dayslot_mail ) {
			return $this->dayslot_mail;
		}
		return dayslot_email_compose( $this->dayslot_id, $this->object instanceof WC_Order ? $this->object : null );
	}

	public function get_subject() {
		$mail = $this->dayslot_mail();
		return $mail ? $mail['subject'] : parent::get_subject();
	}

	public function get_heading() {
		$mail = $this->dayslot_mail();
		return $mail ? $mail['heading'] : parent::get_heading();
	}

	public function get_default_subject() {
		$tpl = dayslot_email_template( $this->dayslot_id );
		return $tpl ? $tpl['subject'] : '';
	}

	public function get_default_heading() {
		$tpl = dayslot_email_template( $this->dayslot_id );
		return $tpl ? $tpl['heading'] : '';
	}

	/**
	 * The body: the Dayslot design, or the WooCommerce frame for the "WooCommerce" look.
	 * Also used by the WooCommerce e-mail preview (with its sample order).
	 */
	public function get_content_html() {
		$mail = $this->dayslot_mail();
		if ( ! $mail ) {
			return '';
		}
		return $mail['html'] ? $mail['html'] : WC()->mailer()->wrap_message( $mail['heading'], $mail['body'] );
	}

	public function get_content_plain() {
		return wp_strip_all_tags( $this->get_content_html() );
	}

	/**
	 * Our own designs already carry inline styles: the WooCommerce styles are not pressed on them.
	 */
	public function style_inline( $content ) {
		return 0 === stripos( ltrim( $content ), '<!doctype' ) ? $content : parent::style_inline( $content );
	}

	/**
	 * Send one Dayslot e-mail. Returns true when it went out.
	 */
	public function dayslot_send( $to, $order = null, $plain = array(), $html = array() ) {
		$mail = dayslot_email_compose( $this->dayslot_id, $order, $plain, $html );
		if ( ! $mail ) {
			return false;
		}
		if ( ! $this->customer_email && '' !== trim( (string) parent::get_option( 'recipient', '' ) ) ) {
			$to = $this->get_recipient();
		}
		if ( ! $to ) {
			return false;
		}
		$this->object       = $order;
		$this->dayslot_mail = $mail;
		$this->setup_locale();
		$sent = $this->send( $to, $mail['subject'], $this->get_content(), $this->get_headers(), $this->get_attachments() );
		$this->restore_locale();
		$this->dayslot_mail = null;
		return (bool) $sent;
	}
}

// One class per e-mail: WooCommerce tells e-mails apart by their class (e.g. in its e-mail preview).
// phpcs:disable Generic.Files.OneObjectStructurePerFile.MultipleFound, Generic.Classes.OpeningBraceSameLine.ContentAfterBrace, PEAR.NamingConventions.ValidClassName.Invalid
class Dayslot_Email_date_change extends Dayslot_WC_Email {}
class Dayslot_Email_reminder extends Dayslot_WC_Email {}
class Dayslot_Email_reminder_pickup extends Dayslot_WC_Email {}
class Dayslot_Email_login_link extends Dayslot_WC_Email {}
class Dayslot_Email_reschedule_admin extends Dayslot_WC_Email {}
class Dayslot_Email_ready extends Dayslot_WC_Email {}
class Dayslot_Email_ready_pickup extends Dayslot_WC_Email {}
class Dayslot_Email_review extends Dayslot_WC_Email {}
// phpcs:enable
