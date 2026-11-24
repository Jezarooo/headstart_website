<?php
/**
 * Uninstall: the plugin stores nothing in the database (no options, transients, tables or post meta),
 * so there is nothing to remove. Parents' plans live only in their own browser (localStorage).
 */
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}
