<?php
/**
 * Uninstall: removes the sheet address, the last check, and the cached and last good copies of the ECA list.
 * Parents' plans live only in their own browser (localStorage), so there is nothing else to remove.
 */
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}
delete_option( 'hs_eca_planner_feed_url' );
delete_option( 'hs_eca_planner_feed_status' );
delete_option( 'hs_eca_sheets_last_good' );
delete_transient( 'hs_eca_sheets' );
delete_transient( 'hs_eca_sheets_first_try' ); // no longer set since 0.3.1; old installs may still have it
wp_clear_scheduled_hook( 'hs_eca_planner_refresh_event' );
