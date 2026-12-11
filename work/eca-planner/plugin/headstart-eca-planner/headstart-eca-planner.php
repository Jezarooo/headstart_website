<?php
/**
 * Plugin Name:       HeadStart ECA Catalog Browser (demo)
 * Description:       Parent-facing ECA Catalog Browser. Add the [hs_eca_planner] shortcode to a page (in Divi: a Code module in a full-width row). Demo: uses a bundled snapshot of the ECA sheet; nothing is stored on the server.
 * Version:           0.2.0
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

define( 'HS_ECA_PLANNER_VERSION', '0.2.0' );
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
	wp_register_script( 'hs-eca-planner', HS_ECA_PLANNER_URL . $js, array(), $ver_js, true );

	// Load the stylesheet in <head> on pages that use the shortcode, so there's no flash of unstyled content.
	if ( hs_eca_planner_page_uses_shortcode() ) {
		wp_enqueue_style( 'hs-eca-planner' );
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
 * [hs_eca_planner notice="1"]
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

	$atts = shortcode_atts( array( 'notice' => '1' ), $atts, 'hs_eca_planner' );

	if ( ! wp_script_is( 'hs-eca-planner', 'registered' ) ) {
		hs_eca_planner_register_assets();
	}
	wp_enqueue_style( 'hs-eca-planner' );
	wp_enqueue_script( 'hs-eca-planner' );

	$portal = 'https://headstartphuket.com/en/parent-portal';
	$html   = '';
	if ( '0' !== (string) $atts['notice'] ) {
		$html .= '<p class="hs-eca-planner-notice" style="margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#fdf3da;color:#003057;font-size:14px;">'
			. esc_html__( 'This activity browser is designed to help you explore and organise your child’s ECA options. Please remember that all ECA bookings must be made through your Engage Parent Portal.', 'hs-eca-planner' )
			. '</p>';
	}
	$html .= '<div id="hs-eca-planner">'
		. '<p class="hs-eca-planner-loading" style="margin:0;padding:24px 0;color:#4a5568;">' . esc_html__( 'Loading the ECA Catalog Browser…', 'hs-eca-planner' ) . '</p>'
		. '<noscript><p>' . esc_html__( 'The ECA Catalog Browser needs JavaScript. ECAs are booked in the Engage Parent Portal:', 'hs-eca-planner' )
		. ' <a href="' . esc_url( $portal ) . '">' . esc_html__( 'Open the Parent Portal', 'hs-eca-planner' ) . '</a></p></noscript>'
		. '</div>';
	return $html;
}
add_shortcode( 'hs_eca_planner', 'hs_eca_planner_shortcode' );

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
