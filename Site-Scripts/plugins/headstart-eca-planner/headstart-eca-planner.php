<?php
/**
 * Plugin Name:       HeadStart ECA Catalog Browser
 * Description:       Parent-facing ECA Catalog Browser. Add the [hs_eca_planner] shortcode to a page (in Divi: a Code module in a full-width row). Reads the ECA sheet through a Google Apps Script web app (Settings → ECA Catalog Browser), cached for 10 minutes; falls back to a bundled snapshot.
 * Version:           0.4.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            HeadStart International School Phuket
 * License:           Proprietary
 * Text Domain:       hs-eca-planner
 *
 * Based on the HeadStart ECA Picker built by a HeadStart parent (github.com/damuraiz/headstart-dashboard),
 * used and adapted with their permission.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'HS_ECA_PLANNER_VERSION', '0.4.0' );
define( 'HS_ECA_PLANNER_FEED_OPTION', 'hs_eca_planner_feed_url' );
define( 'HS_ECA_PLANNER_STATUS_OPTION', 'hs_eca_planner_feed_status' );
define( 'HS_ECA_PLANNER_LAST_GOOD_OPTION', 'hs_eca_sheets_last_good' );
define( 'HS_ECA_PLANNER_CACHE', 'hs_eca_sheets' );
define( 'HS_ECA_PLANNER_CACHE_TTL', 10 * MINUTE_IN_SECONDS );
define( 'HS_ECA_PLANNER_MAX_BYTES', 5 * MB_IN_BYTES );
define( 'HS_ECA_PLANNER_URL', plugin_dir_url( __FILE__ ) );
define( 'HS_ECA_PLANNER_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Register (not enqueue) the assets. They are only enqueued by the shortcode,
 * so no other page on the site loads them.
 */
function hs_eca_planner_register_assets() {
	$js  = 'assets/eca-planner.js';
	$css = 'assets/eca-planner.css';
	// Version by file modification time so a new build busts caches (Cloudflare, browsers).
	$ver_js  = file_exists( HS_ECA_PLANNER_DIR . $js ) ? (string) filemtime( HS_ECA_PLANNER_DIR . $js ) : HS_ECA_PLANNER_VERSION;
	$ver_css = file_exists( HS_ECA_PLANNER_DIR . $css ) ? (string) filemtime( HS_ECA_PLANNER_DIR . $css ) : HS_ECA_PLANNER_VERSION;

	wp_register_style( 'hs-eca-planner', HS_ECA_PLANNER_URL . $css, array(), $ver_css );
	$intro = 'intro/eca-intro.css';
	wp_register_style( 'hs-eca-planner-intro', HS_ECA_PLANNER_URL . $intro, array(), file_exists( HS_ECA_PLANNER_DIR . $intro ) ? (string) filemtime( HS_ECA_PLANNER_DIR . $intro ) : HS_ECA_PLANNER_VERSION );
	wp_register_script( 'hs-eca-planner', HS_ECA_PLANNER_URL . $js, array(), $ver_js, true );

	// Load the stylesheet in <head> on pages that use the shortcode, so there's no flash of unstyled content.
	if ( hs_eca_planner_page_uses_shortcode() ) {
		wp_enqueue_style( 'hs-eca-planner' );
		wp_enqueue_style( 'hs-eca-planner-intro' );
	}
}

/**
 * Whether the current singular page contains the shortcode. Divi 5 keeps shortcodes inside
 * block JSON, so a plain text check is more reliable than has_shortcode().
 *
 * @return bool
 */
function hs_eca_planner_page_uses_shortcode() {
	if ( ! is_singular() ) {
		return false;
	}
	$post = get_post();
	return $post && false !== strpos( (string) $post->post_content, '[hs_eca_planner' );
}
add_action( 'wp_enqueue_scripts', 'hs_eca_planner_register_assets' );

/**
 * The bundle is an ES module. Only our own handle is changed.
 *
 * @param string $tag    Script tag.
 * @param string $handle Script handle.
 * @return string
 */
function hs_eca_planner_module_tag( $tag, $handle ) {
	if ( 'hs-eca-planner' !== $handle || false !== strpos( $tag, 'type="module"' ) ) {
		return $tag;
	}
	return str_replace( '<script ', '<script type="module" ', $tag );
}
add_filter( 'script_loader_tag', 'hs_eca_planner_module_tag', 10, 2 );

/**
 * [hs_eca_planner]  (add notice="1" to show the ECA lead's note above it)
 *
 * Outputs the mount point; the app renders into it. Takes no user input apart from the
 * on/off "notice" attribute. Only the first use on a page renders (the app needs a unique ID).
 *
 * @param array|string $atts Shortcode attributes.
 * @return string
 */
function hs_eca_planner_shortcode( $atts ) {
	static $rendered = false;
	if ( $rendered ) {
		return '';
	}
	// Only count a render inside the main loop: Yoast and Divi run the_content earlier
	// (for meta descriptions etc.), and that used to use up the one render and leave the
	// page empty. Fix by the live developer, carried over from live (11 Dec 2026).
	if ( in_the_loop() ) {
		$rendered = true;
	}

	$atts = shortcode_atts(
		array(
			'notice'          => '0',
			'intro'           => '1',
			'intro_image'     => '',
			'intro_image_alt' => '',
		),
		$atts,
		'hs_eca_planner'
	);

	if ( ! wp_script_is( 'hs-eca-planner', 'registered' ) ) {
		hs_eca_planner_register_assets();
	}
	// Not on search results, archives or feeds, where the shortcode runs on an excerpt.
	if ( is_singular() ) {
		wp_enqueue_style( 'hs-eca-planner' );
		wp_enqueue_style( 'hs-eca-planner-intro' );
		wp_enqueue_script( 'hs-eca-planner' );
	}

	$portal = 'https://headstartphuket.com/en/parent-portal';
	$html   = '';
	if ( '1' === (string) $atts['notice'] ) {
		$html .= '<p class="hs-eca-planner-notice" style="margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#fdf3da;color:#003057;font-size:14px;">'
			. esc_html__( 'This activity browser is designed to help you explore and organise your child’s ECA options. Please remember that all ECA bookings must be made through your Engage Parent Portal.', 'hs-eca-planner' )
			. '</p>';
	}
	if ( '0' !== (string) $atts['intro'] ) {
		$html .= hs_eca_planner_intro( (string) $atts['intro_image'], (string) $atts['intro_image_alt'] );
	}
	$feed = hs_eca_planner_feed_url() ? ' data-feed="' . esc_url( rest_url( 'hs/v1/eca-sheets' ) ) . '"' : '';
	$html .= '<div id="hs-eca-planner"' . $feed . '>'
		. '<p class="hs-eca-planner-loading" style="margin:0;padding:24px 0;color:#4a5568;">' . esc_html__( 'Loading the ECA Catalog Browser…', 'hs-eca-planner' ) . '</p>'
		. '<noscript><p>' . esc_html__( 'The ECA Catalog Browser needs JavaScript. ECAs are booked in the Engage Parent Portal:', 'hs-eca-planner' )
		. ' <a href="' . esc_url( $portal ) . '">' . esc_html__( 'Open the Parent Portal', 'hs-eca-planner' ) . '</a></p></noscript>'
		. '</div>';
	return $html;
}
add_shortcode( 'hs_eca_planner', 'hs_eca_planner_shortcode' );

/**
 * The 50/50 intro above the browser: what the browser is for, and a large IMPORTANT note that
 * nothing here is booked. Wording approved by Jeremy (16 Dec 2026). Photo on the right, set with
 * intro_image="<media ID or URL>"; without one, the words take the full width.
 *
 * @param string $image Media library ID or image URL (optional).
 * @param string $alt   Alt text for an image given by URL (a media ID uses its own alt text).
 * @return string
 */
function hs_eca_planner_intro( $image, $alt ) {
	$img = '';
	if ( ctype_digit( $image ) ) {
		$img = wp_get_attachment_image(
			(int) $image,
			'large',
			false,
			array(
				'sizes'   => '(max-width: 860px) 100vw, 50vw',
				'loading' => 'eager',
			)
		);
	} elseif ( '' !== $image && wp_http_validate_url( $image ) ) {
		$img = '<img src="' . esc_url( $image ) . '" alt="' . esc_attr( $alt ) . '" loading="eager" decoding="async">';
	}
	$icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';

	return '<section class="hs-eca-intro' . ( $img ? ' has-image' : '' ) . '" aria-labelledby="hs-eca-intro-title">'
		. '<div class="hs-eca-intro__text">'
		. '<h2 id="hs-eca-intro-title" class="hs-eca-intro__title">' . esc_html__( 'Plan your child’s ECAs', 'hs-eca-planner' ) . '</h2>'
		. '<p class="hs-eca-intro__lead">' . esc_html__( 'Use this ECA Catalog Browser to see the activities your child can join, try out different combinations across the week, spot clashes and estimate the cost for the term.', 'hs-eca-planner' ) . '</p>'
		. '<div class="hs-eca-intro__important" role="note">'
		. '<span class="hs-eca-intro__chip">' . $icon . esc_html__( 'Important', 'hs-eca-planner' ) . '</span>'
		. '<p><strong>' . esc_html__( 'Nothing here is booked or reserved.', 'hs-eca-planner' ) . '</strong> '
		. esc_html__( 'All ECA bookings must be made through the Engage Parent Portal, where places are first come, first served.', 'hs-eca-planner' ) . '</p>'
		. '</div></div>'
		. ( $img ? '<figure class="hs-eca-intro__media">' . $img . '</figure>' : '' )
		. '</section>';
}

/**
 * Keep the demo page out of search results (snapshot data). Turn off with:
 * add_filter( 'hs_eca_planner_noindex', '__return_false' );
 *
 * @param array $robots Robots directives.
 * @return array
 */
function hs_eca_planner_robots( $robots ) {
	if ( ! apply_filters( 'hs_eca_planner_noindex', true ) ) {
		return $robots;
	}
	if ( hs_eca_planner_page_uses_shortcode() ) {
		$robots['noindex']  = true;
		$robots['nofollow'] = true;
	}
	return $robots;
}
add_filter( 'wp_robots', 'hs_eca_planner_robots' );

/* ---------------------------------------------------------------------------------------------
 * Live data: the ECA sheet through a Google Apps Script web app (0.3.0).
 * WordPress fetches the script's address on the server, so the address isn't shown to visitors.
 * The reply is checked and kept as a "last good" copy. Google takes about 15 seconds to answer, so
 * visitors are always served the last good copy at once; when it is over 10 minutes old, a fresh copy
 * is fetched in the background (WP-Cron). The browser falls back to its bundled snapshot if nothing works.
 * ------------------------------------------------------------------------------------------- */

/**
 * The saved Apps Script web app address, or '' when not set.
 *
 * @return string
 */
function hs_eca_planner_feed_url() {
	return (string) get_option( HS_ECA_PLANNER_FEED_OPTION, '' );
}

/**
 * Only Google Apps Script web app addresses are accepted.
 *
 * @param string $url Address to check.
 * @return bool
 */
function hs_eca_planner_is_script_url( $url ) {
	return (bool) preg_match( '#^https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec$#', (string) $url );
}

/**
 * Whether a decoded reply looks like the ECA feed.
 *
 * @param mixed $data Decoded JSON.
 * @return true|string True, or the reason it was refused.
 */
function hs_eca_planner_check_feed( $data ) {
	if ( ! is_array( $data ) ) {
		return 'The reply was not JSON.';
	}
	if ( ! empty( $data['error'] ) ) {
		return 'The script reported: ' . sanitize_text_field( (string) $data['error'] );
	}
	if ( 1 !== (int) ( $data['feedVersion'] ?? 0 ) ) {
		return 'Unknown feed version.';
	}
	foreach ( array( 'chaofah', 'cherngtalay' ) as $campus ) {
		$rows = $data['campuses'][ $campus ]['rows'] ?? null;
		if ( ! is_array( $rows ) || count( $rows ) < 20 ) {
			return 'The ' . $campus . ' list is missing or nearly empty.';
		}
	}
	return true;
}

/**
 * Whether a sheet row is internal (staff duties, pastoral meetings, rainy-day cover) and must not
 * be public. Same rules the browser uses to hide these rows (assets/eca-planner.js: Oc, Su, Cu).
 *
 * @param array $row One feed row.
 * @return bool
 */
function hs_eca_planner_is_internal_row( $row ) {
	$type    = (string) ( $row['type'] ?? '' );
	$section = (string) ( $row['section'] ?? '' );
	$title   = (string) ( $row['title'] ?? '' );
	return false !== stripos( $type, 'duty' )
		|| preg_match( '/rainy day|staff dut|for parents|leadership/i', $section )
		|| preg_match( '/leadership|\blead\b|meeting|monitoring/i', $title )
		|| preg_match( '/^eca monitoring/i', $section );
}

/**
 * Drop internal rows and the sheet row number from every campus list, so the public REST route
 * serves only what parents see. The Apps Script cannot be changed from here, so this is the filter.
 *
 * @param array $data Checked feed.
 * @return array
 */
function hs_eca_planner_filter_feed( $data ) {
	foreach ( array( 'chaofah', 'cherngtalay' ) as $campus ) {
		$rows = array();
		foreach ( $data['campuses'][ $campus ]['rows'] as $row ) {
			if ( ! is_array( $row ) || hs_eca_planner_is_internal_row( $row ) ) {
				continue;
			}
			unset( $row['row'] );
			$rows[] = $row;
		}
		$data['campuses'][ $campus ]['rows'] = $rows;
	}
	return $data;
}

/**
 * Fetch the feed from Google now. Saves the cache, the last good copy and a status line.
 *
 * @return array|WP_Error Feed data on success.
 */
function hs_eca_planner_fetch_feed() {
	$url = hs_eca_planner_feed_url();
	if ( ! hs_eca_planner_is_script_url( $url ) ) {
		return new WP_Error( 'not_configured', 'No Apps Script address is set.' );
	}
	$started  = microtime( true );
	// The safe variant also checks each redirect's address; the size cap stops an oversized reply
	// filling memory (the real feed is well under 1 MB; a cut-off reply fails the JSON check below).
	$response = wp_safe_remote_get(
		$url,
		array(
			'timeout'             => 30,
			'redirection'         => 5,
			'limit_response_size' => HS_ECA_PLANNER_MAX_BYTES,
		)
	);
	$error    = null;
	$data     = null;
	if ( is_wp_error( $response ) ) {
		$error = $response->get_error_message();
	} elseif ( 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
		$error = 'Google answered with status ' . (int) wp_remote_retrieve_response_code( $response ) . '.';
	} else {
		$data  = json_decode( wp_remote_retrieve_body( $response ), true );
		$check = hs_eca_planner_check_feed( $data );
		if ( true !== $check ) {
			$error = $check;
		} else {
			$data = hs_eca_planner_filter_feed( $data );
		}
	}
	$status = array(
		'time'    => time(),
		'seconds' => round( microtime( true ) - $started, 1 ),
		'error'   => $error,
		'counts'  => $error ? null : array(
			'chaofah'     => count( $data['campuses']['chaofah']['rows'] ),
			'cherngtalay' => count( $data['campuses']['cherngtalay']['rows'] ),
		),
	);
	update_option( HS_ECA_PLANNER_STATUS_OPTION, $status, false );
	if ( $error ) {
		return new WP_Error( 'fetch_failed', $error );
	}
	$payload = array( 'fetchedAt' => gmdate( 'c' ), 'data' => $data );
	set_transient( HS_ECA_PLANNER_CACHE, 1, HS_ECA_PLANNER_CACHE_TTL );
	update_option( HS_ECA_PLANNER_LAST_GOOD_OPTION, $payload, false );
	return $payload;
}

/**
 * GET /wp-json/hs/v1/eca-sheets: the cached feed for the browser. Public and read-only; takes no input.
 *
 * @return WP_REST_Response|WP_Error
 */
function hs_eca_planner_rest_feed() {
	if ( ! hs_eca_planner_feed_url() ) {
		return new WP_Error( 'not_configured', 'The ECA sheet connection is not set up.', array( 'status' => 404 ) );
	}
	$payload = get_option( HS_ECA_PLANNER_LAST_GOOD_OPTION );
	if ( ! is_array( $payload ) ) {
		// Nothing saved yet: never wait for Google inside a visitor's request. Ask WP-Cron for a fetch
		// and answer "not available" at once (the browser then shows its bundled list). The freshness
		// transient (10 min after a schedule, 1 min after a failed fetch) throttles this, so a wrong
		// address can't queue a fetch on every visit.
		if ( false === get_transient( HS_ECA_PLANNER_CACHE ) ) {
			hs_eca_planner_schedule_refresh();
		}
		return new WP_Error( 'unavailable', 'The ECA list is not available right now.', array( 'status' => 503 ) );
	} elseif ( false === get_transient( HS_ECA_PLANNER_CACHE ) ) {
		hs_eca_planner_schedule_refresh();
	}
	$status   = get_option( HS_ECA_PLANNER_STATUS_OPTION );
	$response = new WP_REST_Response(
		array(
			'fetchedAt' => $payload['fetchedAt'],
			// The last check failed and the copy is over a day old: the browser says it may be out of date.
			'stale'     => is_array( $status ) && ! empty( $status['error'] ) && strtotime( $payload['fetchedAt'] ) < time() - DAY_IN_SECONDS,
			'data'      => $payload['data'],
		)
	);
	$response->header( 'Cache-Control', 'public, max-age=300' );
	return $response;
}

/**
 * Ask WP-Cron to fetch a fresh copy soon, once. The transient marks the copy as fresh for 10 minutes
 * (or 1 minute after a failure, so Google isn't asked on every visit).
 */
function hs_eca_planner_schedule_refresh() {
	set_transient( HS_ECA_PLANNER_CACHE, 1, HS_ECA_PLANNER_CACHE_TTL );
	if ( ! wp_next_scheduled( 'hs_eca_planner_refresh_event' ) ) {
		wp_schedule_single_event( time(), 'hs_eca_planner_refresh_event' );
	}
}
add_action(
	'hs_eca_planner_refresh_event',
	function () {
		if ( is_wp_error( hs_eca_planner_fetch_feed() ) ) {
			set_transient( HS_ECA_PLANNER_CACHE, 1, MINUTE_IN_SECONDS );
		}
	}
);

// Deactivating the plugin drops any background fetch still waiting to run.
register_deactivation_hook(
	__FILE__,
	function () {
		wp_clear_scheduled_hook( 'hs_eca_planner_refresh_event' );
	}
);

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'hs/v1',
			'/eca-sheets',
			array(
				'methods'             => 'GET',
				'callback'            => 'hs_eca_planner_rest_feed',
				'permission_callback' => '__return_true',
			)
		);
	}
);

/* ---- Settings → ECA Catalog Browser (administrators only) ---- */

/**
 * Keep only a valid Apps Script address; anything else keeps the old value and shows an error.
 *
 * @param string $value Submitted address.
 * @return string
 */
function hs_eca_planner_sanitize_feed_url( $value ) {
	$value = trim( (string) $value );
	if ( '' === $value || hs_eca_planner_is_script_url( $value ) ) {
		if ( $value !== hs_eca_planner_feed_url() ) {
			// Keep the last good copy: if the new address is wrong, parents still get the old list.
			// The next successful fetch replaces it.
			delete_transient( HS_ECA_PLANNER_CACHE );
			delete_option( HS_ECA_PLANNER_STATUS_OPTION );
			if ( '' !== $value ) {
				hs_eca_planner_schedule_refresh();
			}
		}
		return $value;
	}
	add_settings_error( HS_ECA_PLANNER_FEED_OPTION, 'bad_url', 'Only a Google Apps Script web app address is accepted (https://script.google.com/macros/s/…/exec).' );
	return hs_eca_planner_feed_url();
}

add_action(
	'admin_init',
	function () {
		register_setting(
			'hs_eca_planner',
			HS_ECA_PLANNER_FEED_OPTION,
			array(
				'type'              => 'string',
				'sanitize_callback' => 'hs_eca_planner_sanitize_feed_url',
				'default'           => '',
			)
		);
	}
);

add_action(
	'admin_menu',
	function () {
		add_options_page( 'ECA Catalog Browser', 'ECA Catalog Browser', 'manage_options', 'hs-eca-planner', 'hs_eca_planner_settings_page' );
	}
);

/**
 * "Fetch now": clears the cache and asks Google straight away.
 */
function hs_eca_planner_refresh_now() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'hs-eca-planner' ) );
	}
	check_admin_referer( 'hs_eca_planner_refresh' );
	delete_transient( HS_ECA_PLANNER_CACHE );
	hs_eca_planner_fetch_feed();
	wp_safe_redirect( admin_url( 'options-general.php?page=hs-eca-planner' ) );
	exit;
}
add_action( 'admin_post_hs_eca_planner_refresh', 'hs_eca_planner_refresh_now' );

/**
 * The settings page.
 */
function hs_eca_planner_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$status = get_option( HS_ECA_PLANNER_STATUS_OPTION );
	?>
	<div class="wrap">
		<h1>ECA Catalog Browser</h1>
		<p>The browser reads the ECA sheet through a Google Apps Script web app. Visitors always get the last good copy straight away; when it is over 10 minutes old, WordPress fetches a fresh one in the background (Google takes about 15 seconds). If the sheet or Google has a problem, the last good copy stays. Leave the address empty to use the list bundled with the plugin.</p>
		<form method="post" action="options.php">
			<?php settings_fields( 'hs_eca_planner' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="hs-eca-feed-url">Apps Script web app address</label></th>
					<td>
						<input type="url" class="large-text code" id="hs-eca-feed-url" name="<?php echo esc_attr( HS_ECA_PLANNER_FEED_OPTION ); ?>" value="<?php echo esc_attr( hs_eca_planner_feed_url() ); ?>" placeholder="https://script.google.com/macros/s/…/exec">
						<p class="description">From the sheet: Extensions → Apps Script → Deploy → Manage deployments → Web app URL.</p>
					</td>
				</tr>
			</table>
			<?php submit_button( 'Save address' ); ?>
		</form>
		<?php if ( hs_eca_planner_feed_url() ) : ?>
			<h2>Last check</h2>
			<?php if ( is_array( $status ) ) : ?>
				<p>
					<?php echo esc_html( wp_date( 'j M Y, H:i', (int) $status['time'] ) ); ?>
					(<?php echo esc_html( (string) $status['seconds'] ); ?> s):
					<?php if ( $status['error'] ) : ?>
						<strong style="color:#b32d2e;">Failed.</strong> <?php echo esc_html( (string) $status['error'] ); ?> The browser shows the last good copy.
					<?php else : ?>
						<strong>OK.</strong> Chaofah City <?php echo esc_html( (string) $status['counts']['chaofah'] ); ?> rows, Cherngtalay <?php echo esc_html( (string) $status['counts']['cherngtalay'] ); ?> rows.
					<?php endif; ?>
				</p>
			<?php else : ?>
				<p>Not checked yet.</p>
			<?php endif; ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="hs_eca_planner_refresh">
				<?php wp_nonce_field( 'hs_eca_planner_refresh' ); ?>
				<?php submit_button( 'Fetch now', 'secondary', 'submit', false ); ?>
				<span class="description">Use after changing the sheet, to skip the 10-minute wait. Takes about 15 seconds.</span>
			</form>
		<?php endif; ?>
	</div>
	<?php
}
