<?php

/**
 * Events-Calendar--Feed-Sync
 */
/**
 * Keeps the `events` posts in step with the master calendar sheet's "Website feed".
 *
 * The feed is a CSV: one row per event that parents should see, with a stable
 * event_id. A run adds new events, updates changed ones and moves to the Bin the
 * ones that have left the feed. It only ever touches posts that carry the meta
 * `_hs_feed_event_id` (posts it made or took over), and only events that end today
 * or later. Nothing is deleted for good.
 *
 * Admin page: Events Calendar > Sheet sync (administrators).
 * On/Off switch at the top of that page, off by default. While off: no nightly run, no Apply.
 * Nightly run (when on): WP-Cron hook `hs_events_feed_sync_nightly`, 04:00 Bangkok.
 * Feed address: built in (hs_efs_default_url()); the Feed address box on the page overrides it.
 *
 * Stored data: options `hs_events_feed_settings`, `hs_events_feed_log` (neither
 * autoloaded); post meta `_hs_feed_event_id`.
 *
 * Sections 1-2 are plain PHP with no WordPress calls, so work/events-feed-sync/tests/run.php
 * can test them on their own.
 */

// =====================================================================
// 1. READING THE FEED (plain PHP)
// =====================================================================

if ( ! function_exists( 'hs_efs_columns' ) ) :

function hs_efs_columns() {
	return array(
		'event_id', 'event_title', 'event_start_date', 'event_end_date', 'is_all_day',
		'event_start_time', 'event_end_time', 'event_category', 'event_location',
		'event_blurb', 'registration_type', 'target_campus',
	);
}

/** Collapse runs of spaces and trim, the way WordPress stores a title. */
function hs_efs_clean( $s ) {
	return trim( preg_replace( '/\s+/u', ' ', (string) $s ) );
}

function hs_efs_valid_date( $ymd ) {
	if ( ! preg_match( '/^(\d{4})(\d{2})(\d{2})$/', (string) $ymd, $m ) ) {
		return false;
	}
	return checkdate( (int) $m[2], (int) $m[3], (int) $m[1] );
}

/**
 * Turn the feed's CSV text into rows.
 *
 * @return array ok (bool), error (string), rows (event_id => row), skipped (list of line + why), skipped_ids (event_id => true), total (int)
 */
function hs_efs_parse_csv( $text ) {
	$out  = array( 'ok' => false, 'error' => '', 'rows' => array(), 'skipped' => array(), 'skipped_ids' => array(), 'total' => 0 );
	$text = (string) $text;
	if ( 0 === strncmp( $text, "\xEF\xBB\xBF", 3 ) ) {
		$text = substr( $text, 3 );
	}
	if ( '' === trim( $text ) ) {
		$out['error'] = 'The feed is empty.';
		return $out;
	}
	if ( false !== stripos( substr( $text, 0, 300 ), '<html' ) || false !== stripos( substr( $text, 0, 300 ), '<!doctype' ) ) {
		$out['error'] = 'The feed address returned a web page, not a CSV file.';
		return $out;
	}

	$h = fopen( 'php://temp', 'r+' );
	fwrite( $h, $text );
	rewind( $h );

	$cols = hs_efs_columns();
	$head = fgetcsv( $h, 0, ',', '"', '' );
	$head = is_array( $head ) ? array_map( 'trim', $head ) : array();
	if ( $head !== $cols ) {
		fclose( $h );
		$out['error'] = 'The heading row is not the one expected. Expected: ' . implode( ', ', $cols ) . '.';
		return $out;
	}

	$line = 1;
	$dupes = array();
	while ( false !== ( $data = fgetcsv( $h, 0, ',', '"', '' ) ) ) {
		$line++;
		if ( array( null ) === $data || '' === trim( implode( '', array_map( 'strval', $data ) ) ) ) {
			continue; // blank line
		}
		if ( count( $data ) !== count( $cols ) ) {
			$out['skipped'][] = array( 'line' => $line, 'why' => 'wrong number of columns' );
			continue;
		}
		$row = array_combine( $cols, array_map( 'trim', $data ) );
		$row['event_title']    = hs_efs_clean( $row['event_title'] );
		$row['event_location'] = hs_efs_clean( $row['event_location'] );
		if ( '' === $row['event_end_date'] ) {
			$row['event_end_date'] = $row['event_start_date'];
		}

		$why = '';
		if ( '' === $row['event_id'] ) {
			$why = 'no event_id';
		} elseif ( '' === $row['event_title'] ) {
			$why = 'no title';
		} elseif ( ! hs_efs_valid_date( $row['event_start_date'] ) || ! hs_efs_valid_date( $row['event_end_date'] ) ) {
			$why = 'date is not yyyymmdd';
		} elseif ( $row['event_end_date'] < $row['event_start_date'] ) {
			$why = 'ends before it starts';
		} elseif ( ! in_array( $row['target_campus'], array( 'chaofah', 'cherngtalay', 'both' ), true ) ) {
			$why = 'campus is not chaofah, cherngtalay or both';
		} elseif ( ! in_array( $row['is_all_day'], array( '0', '1' ), true ) ) {
			$why = 'is_all_day is not 1 or 0';
		} elseif ( ! preg_match( '/^(|([01]\d|2[0-3]):[0-5]\d)$/', $row['event_start_time'] ) || ! preg_match( '/^(|([01]\d|2[0-3]):[0-5]\d)$/', $row['event_end_time'] ) ) {
			$why = 'time is not HH:MM';
		}
		if ( '' !== $why ) {
			$out['skipped'][] = array( 'line' => $line, 'why' => $why . ( '' !== $row['event_id'] ? ' (' . $row['event_id'] . ')' : '' ) );
			if ( '' !== $row['event_id'] ) {
				$out['skipped_ids'][ $row['event_id'] ] = true; // its event must not be taken for one that left the feed
			}
			continue;
		}
		if ( isset( $out['rows'][ $row['event_id'] ] ) ) {
			$dupes[ $row['event_id'] ] = true;
			continue;
		}
		$out['rows'][ $row['event_id'] ] = $row;
	}
	fclose( $h );

	$out['total'] = count( $out['rows'] );
	if ( $dupes ) {
		$out['error'] = 'The same event_id appears more than once: ' . implode( ', ', array_slice( array_keys( $dupes ), 0, 10 ) ) . '.';
	} elseif ( 0 === $out['total'] ) {
		$out['error'] = 'The feed has no valid rows.';
	} elseif ( count( $out['skipped'] ) > 5 ) {
		$out['error'] = count( $out['skipped'] ) . ' rows are not valid (more than 5), so the feed is not trusted. First: line ' . $out['skipped'][0]['line'] . ', ' . $out['skipped'][0]['why'] . '.';
	} else {
		$out['ok'] = true;
	}
	return $out;
}

/** True when the feed is under 80% of the size of the last good one. */
function hs_efs_too_short( $total, $last_total ) {
	return $last_total > 0 && $total < 0.8 * $last_total;
}

// =====================================================================
// 2. WORKING OUT WHAT TO CHANGE (plain PHP)
// =====================================================================

/** Fields the sheet always controls, and fields it only fills when it has a value. */
function hs_efs_always_fields() {
	return array( 'event_title', 'event_start_date', 'event_end_date', 'is_all_day', 'event_start_time', 'event_end_time', 'target_campus' );
}
function hs_efs_optional_fields() {
	return array( 'event_category', 'event_location', 'event_blurb', 'registration_type' );
}

/** Last day of a post's event (its end date, or its start date when it has none). */
function hs_efs_post_end( $post ) {
	$end = isset( $post['event_end_date'] ) ? (string) $post['event_end_date'] : '';
	return '' !== $end ? $end : ( isset( $post['event_start_date'] ) ? (string) $post['event_start_date'] : '' );
}

/** field => array( old, new ) for everything a feed row would change on a post. */
function hs_efs_diff( $row, $post ) {
	$changes = array();
	foreach ( hs_efs_always_fields() as $f ) {
		$old = isset( $post[ $f ] ) ? (string) $post[ $f ] : '';
		$new = (string) $row[ $f ];
		if ( 'is_all_day' === $f ) {
			$old = ( '1' === $old ) ? '1' : '0';
		}
		if ( 'event_title' === $f ) {
			$old = hs_efs_clean( $old );
		}
		if ( $old !== $new ) {
			$changes[ $f ] = array( isset( $post[ $f ] ) ? (string) $post[ $f ] : '', $new );
		}
	}
	foreach ( hs_efs_optional_fields() as $f ) {
		$new = (string) $row[ $f ];
		$old = isset( $post[ $f ] ) ? (string) $post[ $f ] : '';
		if ( '' !== $new && $old !== $new ) {
			$changes[ $f ] = array( $old, $new );
		}
	}
	return $changes;
}

/**
 * Compare the feed with the posts.
 *
 * @param array  $rows  event_id => row, from hs_efs_parse_csv().
 * @param array  $posts List of posts: ID, status, event_id ('' when not ours), then the event fields.
 * @param string $today yyyymmdd.
 * @param array $skipped_ids event_id => true for feed rows that were skipped as invalid: their events are never binned.
 * @return array add, adopt, update, remove, doubles, kept, hand_binned (lists), unchanged, upcoming_managed (counts).
 */
function hs_efs_plan( $rows, $posts, $today, $skipped_ids = array() ) {
	$plan = array( 'add' => array(), 'adopt' => array(), 'update' => array(), 'remove' => array(), 'doubles' => array(), 'kept' => array(), 'hand_binned' => array(), 'unchanged' => 0, 'upcoming_managed' => 0 );

	$managed   = array(); // event_id => post
	$unmanaged = array(); // "title|start" => list of posts
	foreach ( $posts as $p ) {
		$eid = isset( $p['event_id'] ) ? (string) $p['event_id'] : '';
		if ( '' !== $eid ) {
			// Two posts with one id should never happen; prefer the one that is not in the Bin.
			if ( ! isset( $managed[ $eid ] ) || ( 'trash' === $managed[ $eid ]['status'] && 'trash' !== $p['status'] ) ) {
				$managed[ $eid ] = $p;
			}
		} elseif ( 'trash' !== $p['status'] ) {
			$key = strtolower( hs_efs_clean( $p['event_title'] ) ) . '|' . ( isset( $p['event_start_date'] ) ? $p['event_start_date'] : '' );
			$unmanaged[ $key ][] = $p;
		}
	}

	$taken = array(); // unmanaged post IDs taken over in this plan
	foreach ( $rows as $eid => $row ) {
		$row_upcoming = $row['event_end_date'] >= $today;

		if ( isset( $managed[ $eid ] ) ) {
			$p             = $managed[ $eid ];
			$in_bin        = 'trash' === $p['status'];
			$post_upcoming = ! $in_bin && hs_efs_post_end( $p ) >= $today;
			if ( ! $row_upcoming && ! $post_upcoming ) {
				continue; // over on both sides: leave history alone
			}
			if ( $in_bin && empty( $p['sync_binned'] ) ) {
				// Someone binned it by hand: it stays binned. Only posts the sync binned come back.
				$plan['hand_binned'][] = array( 'post' => (int) $p['ID'], 'event_id' => $eid, 'title' => $row['event_title'], 'event_start_date' => $row['event_start_date'], 'event_end_date' => $row['event_end_date'], 'target_campus' => $row['target_campus'] );
				continue;
			}
			$changes = hs_efs_diff( $row, $p );
			if ( $changes || $in_bin ) {
				$plan['update'][] = array( 'post' => (int) $p['ID'], 'event_id' => $eid, 'title' => $row['event_title'], 'changes' => $changes, 'restore' => $in_bin, 'row' => $row );
			} else {
				$plan['unchanged']++;
			}
			continue;
		}

		if ( ! $row_upcoming ) {
			continue;
		}

		// Same title, start date and campus on exactly one post that is not ours: take it over.
		$key   = strtolower( $row['event_title'] ) . '|' . $row['event_start_date'];
		$match = array();
		if ( isset( $unmanaged[ $key ] ) ) {
			foreach ( $unmanaged[ $key ] as $p ) {
				if ( ( isset( $p['target_campus'] ) ? $p['target_campus'] : '' ) === $row['target_campus'] && ! isset( $taken[ $p['ID'] ] ) ) {
					$match[] = $p;
				}
			}
		}
		if ( 1 === count( $match ) ) {
			$taken[ $match[0]['ID'] ] = true;
			$plan['adopt'][]          = array( 'post' => (int) $match[0]['ID'], 'event_id' => $eid, 'title' => $row['event_title'], 'changes' => hs_efs_diff( $row, $match[0] ), 'row' => $row );
		} else {
			$plan['add'][] = $row;
		}
	}

	// Our posts that are still to come but have left the feed: to the Bin.
	foreach ( $managed as $eid => $p ) {
		if ( 'trash' === $p['status'] || hs_efs_post_end( $p ) < $today ) {
			continue;
		}
		$plan['upcoming_managed']++;
		if ( isset( $skipped_ids[ $eid ] ) ) {
			// Its row is in the feed but has a mistake in it: leave the event exactly as it is.
			$plan['kept'][] = array( 'post' => (int) $p['ID'], 'event_id' => $eid, 'title' => $p['event_title'] );
		} elseif ( ! isset( $rows[ $eid ] ) ) {
			$plan['remove'][] = array( 'post' => (int) $p['ID'], 'event_id' => $eid, 'title' => $p['event_title'], 'event_start_date' => $p['event_start_date'], 'event_end_date' => hs_efs_post_end( $p ), 'target_campus' => isset( $p['target_campus'] ) ? $p['target_campus'] : '' );
		}
	}

	// Posts that are not ours, still to come, with the same title and start date as a feed event.
	foreach ( $rows as $row ) {
		if ( $row['event_end_date'] < $today ) {
			continue;
		}
		$key = strtolower( $row['event_title'] ) . '|' . $row['event_start_date'];
		if ( empty( $unmanaged[ $key ] ) ) {
			continue;
		}
		foreach ( $unmanaged[ $key ] as $p ) {
			if ( ! isset( $taken[ $p['ID'] ] ) && hs_efs_post_end( $p ) >= $today ) {
				$plan['doubles'][] = array( 'post' => (int) $p['ID'], 'title' => $p['event_title'], 'event_start_date' => $p['event_start_date'], 'event_end_date' => hs_efs_post_end( $p ), 'target_campus' => isset( $p['target_campus'] ) ? $p['target_campus'] : '' );
			}
		}
	}

	return $plan;
}

/** How many removals a nightly run may make on its own: 10, or 15% of our upcoming posts if that is more. */
function hs_efs_removal_cap( $upcoming_managed ) {
	return (int) max( 10, ceil( 0.15 * $upcoming_managed ) );
}

/** A short fingerprint of a plan, so Apply only does what the check showed. */
function hs_efs_plan_hash( $plan ) {
	$ids = array( array(), array(), array(), array() );
	foreach ( $plan['add'] as $r ) {
		$ids[0][] = $r['event_id'] . '|' . md5( implode( '|', $r ) );
	}
	foreach ( $plan['adopt'] as $a ) {
		$ids[1][] = $a['post'] . '|' . $a['event_id'] . '|' . md5( serialize( $a['changes'] ) );
	}
	foreach ( $plan['update'] as $u ) {
		$ids[2][] = $u['post'] . '|' . md5( serialize( $u['changes'] ) ) . '|' . ( $u['restore'] ? 'r' : '' );
	}
	foreach ( $plan['remove'] as $r ) {
		$ids[3][] = $r['post'];
	}
	return md5( serialize( $ids ) );
}

function hs_efs_plan_is_empty( $plan ) {
	return ! $plan['add'] && ! $plan['adopt'] && ! $plan['update'] && ! $plan['remove'];
}

endif; // plain PHP part

// Everything below needs WordPress.
if ( ! function_exists( 'add_action' ) ) {
	return;
}

// =====================================================================
// 3. SETTINGS, LOG, DATES
// =====================================================================

function hs_efs_post_type() {
	return 'events';
}

function hs_efs_settings() {
	$s = get_option( 'hs_events_feed_settings', array() );
	return wp_parse_args( is_array( $s ) ? $s : array(), array( 'url' => '', 'on' => 0, 'email' => '', 'author' => 0 ) );
}

/**
 * The built-in feed address: the sheet's "Website feed" tab, published to the web as CSV.
 * Used whenever the Feed address box on the Sheet sync page is empty.
 */
function hs_efs_default_url() {
	return 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR7O32eoUMbMrjvFb-5p7FHXDQZAk1quV5F4OYHLS92JENo6vPx92VZYegcX5IOV6lrt_2vbLyqEul0/pub?gid=588651466&single=true&output=csv';
}

/** The address in use: the one saved on the Sheet sync page, otherwise the built-in one. */
function hs_efs_feed_url() {
	$s = hs_efs_settings();
	return '' !== $s['url'] ? $s['url'] : hs_efs_default_url();
}

/** The switch at the top of the Sheet sync page. Off: no nightly run and no Apply. */
function hs_efs_is_on() {
	$s = hs_efs_settings();
	return ! empty( $s['on'] );
}

function hs_efs_log() {
	$l = get_option( 'hs_events_feed_log', array() );
	return wp_parse_args( is_array( $l ) ? $l : array(), array( 'runs' => array(), 'last_total' => 0 ) );
}

function hs_efs_save_log( $log ) {
	$log['runs'] = array_slice( $log['runs'], 0, 20 );
	update_option( 'hs_events_feed_log', $log, false );
}

/** Add a line to "Last runs". $entry: who, src, ok, msg, add, upd, rem, held. */
function hs_efs_record( $entry, $good_total = null ) {
	$log = hs_efs_log();
	array_unshift( $log['runs'], array_merge( array( 't' => time(), 'who' => '', 'src' => 'feed', 'ok' => true, 'msg' => '', 'add' => 0, 'upd' => 0, 'rem' => 0, 'held' => 0 ), $entry ) );
	if ( null !== $good_total ) {
		$log['last_total'] = (int) $good_total;
	}
	hs_efs_save_log( $log );
}

/** Today in Bangkok, yyyymmdd. */
function hs_efs_today() {
	return wp_date( 'Ymd', null, new DateTimeZone( 'Asia/Bangkok' ) );
}

function hs_efs_nice_date( $ymd ) {
	$t = strtotime( (string) $ymd );
	return $t ? gmdate( 'D j M Y', $t ) : (string) $ymd;
}

function hs_efs_nice_range( $start, $end ) {
	return hs_efs_nice_date( $start ) . ( $end && $end !== $start ? ' to ' . hs_efs_nice_date( $end ) : '' );
}

// =====================================================================
// 4. FETCHING THE FEED AND READING THE POSTS
// =====================================================================

/** @return array ok, error, text */
function hs_efs_fetch( $url ) {
	if ( '' === $url ) {
		return array( 'ok' => false, 'error' => 'No feed address is set.', 'text' => '' );
	}
	$r = wp_remote_get( $url, array( 'timeout' => 30, 'redirection' => 5 ) );
	if ( is_wp_error( $r ) ) {
		return array( 'ok' => false, 'error' => 'The feed could not be reached: ' . $r->get_error_message(), 'text' => '' );
	}
	$code = (int) wp_remote_retrieve_response_code( $r );
	if ( 200 !== $code ) {
		return array( 'ok' => false, 'error' => 'The feed address answered ' . $code . ', not 200.', 'text' => '' );
	}
	return array( 'ok' => true, 'error' => '', 'text' => (string) wp_remote_retrieve_body( $r ) );
}

/** Every event post (Bin included) in the shape hs_efs_plan() wants. */
function hs_efs_load_posts() {
	$ids = get_posts( array(
		'post_type'        => hs_efs_post_type(),
		'post_status'      => array( 'publish', 'draft', 'private', 'pending', 'future', 'trash' ),
		'numberposts'      => -1,
		'fields'           => 'ids',
		'orderby'          => 'ID',
		'order'            => 'ASC',
		'suppress_filters' => true,
	) );
	$out = array();
	foreach ( array_chunk( $ids, 200 ) as $chunk ) {
		_prime_post_caches( $chunk, false, true );
		foreach ( $chunk as $id ) {
			$p = array(
				'ID'          => (int) $id,
				'status'      => get_post_status( $id ),
				'event_id'    => (string) get_post_meta( $id, '_hs_feed_event_id', true ),
				'event_title' => get_post_field( 'post_title', $id, 'raw' ),
				'sync_binned' => '' !== (string) get_post_meta( $id, '_hs_feed_binned', true ),
			);
			foreach ( array_merge( hs_efs_always_fields(), hs_efs_optional_fields() ) as $f ) {
				if ( 'event_title' !== $f ) {
					$v       = get_post_meta( $id, $f, true );
					$p[ $f ] = is_scalar( $v ) ? (string) $v : '';
				}
			}
			$out[] = $p;
		}
	}
	return $out;
}

/**
 * Read a CSV text and work out the plan, with every safety check.
 *
 * @return array ok, error, parsed, plan, hash
 */
function hs_efs_check( $text ) {
	$parsed = hs_efs_parse_csv( $text );
	$res    = array( 'ok' => false, 'error' => $parsed['error'], 'parsed' => $parsed, 'plan' => null, 'hash' => '' );
	if ( ! $parsed['ok'] ) {
		return $res;
	}
	$log = hs_efs_log();
	if ( hs_efs_too_short( $parsed['total'], (int) $log['last_total'] ) ) {
		$res['error'] = 'The feed has ' . $parsed['total'] . ' events. The last good one had ' . (int) $log['last_total'] . '. That is under 80%, so it is not trusted.';
		return $res;
	}
	$res['plan'] = hs_efs_plan( $parsed['rows'], hs_efs_load_posts(), hs_efs_today(), $parsed['skipped_ids'] );
	$res['hash'] = hs_efs_plan_hash( $res['plan'] );
	$res['ok']   = true;
	return $res;
}

// =====================================================================
// 5. APPLYING A PLAN
// =====================================================================

function hs_efs_write_fields( $post_id, $values ) {
	foreach ( $values as $f => $v ) {
		if ( 'event_title' === $f ) {
			continue;
		}
		if ( 'is_all_day' === $f ) {
			$v = ( '1' === (string) $v ) ? 1 : 0;
		}
		update_post_meta( $post_id, $f, wp_slash( $v ) );
		if ( 'event_category' === $f && '' !== $v && taxonomy_exists( 'hs_event_category' ) ) {
			wp_set_object_terms( $post_id, $v, 'hs_event_category' );
		}
	}
}

/**
 * Do what a plan says.
 *
 * @param bool $with_removals false = add and update only (a nightly run over its removal cap).
 * @param int  $limit         0 = everything (the nightly run). Otherwise stop after this many events, or after
 *                            20 seconds, so one wp-admin request never runs into the server's time limit.
 * @return array add, upd, rem, errors, left (how many the limit left undone)
 */
function hs_efs_apply( $plan, $with_removals = true, $limit = 0 ) {
	if ( function_exists( 'set_time_limit' ) ) {
		@set_time_limit( 300 );
	}
	$done     = array( 'add' => 0, 'upd' => 0, 'rem' => 0, 'errors' => array(), 'left' => 0 );
	$total    = count( $plan['add'] ) + count( $plan['adopt'] ) + count( $plan['update'] ) + ( $with_removals ? count( $plan['remove'] ) : 0 );
	$tried    = 0;
	$started  = microtime( true );
	$full     = function () use ( &$tried, $limit, $started ) {
		return $limit > 0 && ( $tried >= $limit || ( microtime( true ) - $started ) > 20 );
	};
	$settings = hs_efs_settings();
	$author   = get_current_user_id() ? get_current_user_id() : (int) $settings['author'];

	foreach ( $plan['add'] as $row ) {
		if ( $full() ) {
			break;
		}
		$tried++;
		$id = wp_insert_post( wp_slash( array(
			'post_title'  => $row['event_title'],
			'post_type'   => hs_efs_post_type(),
			'post_status' => 'publish',
			'post_author' => $author,
		) ), true );
		if ( is_wp_error( $id ) || ! $id ) {
			$done['errors'][] = $row['event_id'] . ': ' . ( is_wp_error( $id ) ? $id->get_error_message() : 'could not be created' );
			continue;
		}
		update_post_meta( $id, '_hs_feed_event_id', wp_slash( $row['event_id'] ) );
		$values = $row;
		unset( $values['event_id'] );
		if ( '' === $values['registration_type'] ) {
			$values['registration_type'] = 'none';
		}
		hs_efs_write_fields( $id, $values );
		$done['add']++;
	}

	foreach ( array_merge( $plan['adopt'], $plan['update'] ) as $u ) {
		if ( $full() ) {
			break;
		}
		$tried++;
		$id = (int) $u['post'];
		if ( hs_efs_post_type() !== get_post_type( $id ) ) {
			$done['errors'][] = $u['event_id'] . ': post ' . $id . ' is no longer there';
			continue;
		}
		if ( ! empty( $u['restore'] ) ) {
			wp_untrash_post( $id ); // this also clears the _hs_feed_binned mark (see the untrashed_post hook)
			wp_update_post( array( 'ID' => $id, 'post_status' => 'publish' ) );
		}
		$values = array();
		foreach ( $u['changes'] as $f => $pair ) {
			$values[ $f ] = $pair[1];
		}
		if ( isset( $values['event_title'] ) ) {
			wp_update_post( wp_slash( array( 'ID' => $id, 'post_title' => $values['event_title'] ) ) );
		}
		hs_efs_write_fields( $id, $values );
		update_post_meta( $id, '_hs_feed_event_id', wp_slash( $u['event_id'] ) );
		$done['upd']++;
	}

	if ( $with_removals ) {
		foreach ( $plan['remove'] as $r ) {
			if ( $full() ) {
				break;
			}
			$tried++;
			// Only ever bin a post that carries our mark. _hs_feed_binned says the sync binned it, so the sync may restore it.
			if ( '' !== (string) get_post_meta( (int) $r['post'], '_hs_feed_event_id', true ) ) {
				update_post_meta( (int) $r['post'], '_hs_feed_binned', 1 );
				if ( wp_trash_post( (int) $r['post'] ) ) {
					$done['rem']++;
				} else {
					delete_post_meta( (int) $r['post'], '_hs_feed_binned' );
				}
			}
		}
	}
	$done['left'] = max( 0, $total - $tried );

	if ( ( $done['add'] || $done['upd'] || $done['rem'] ) && function_exists( 'wp_cache_clear_cache' ) ) {
		wp_cache_clear_cache();
	}
	return $done;
}

// A post that leaves the Bin, by the sync or by hand, is no longer "binned by the sync".
add_action( 'untrashed_post', function ( $post_id ) {
	delete_post_meta( $post_id, '_hs_feed_binned' );
} );

// =====================================================================
// 6. NIGHTLY RUN
// =====================================================================

/** Schedules the nightly run when sync is on and there is an address; clears it otherwise. */
function hs_efs_schedule() {
	$next = wp_next_scheduled( 'hs_events_feed_sync_nightly' );
	if ( hs_efs_is_on() && '' !== hs_efs_feed_url() ) {
		if ( ! $next ) {
			$tz   = new DateTimeZone( 'Asia/Bangkok' );
			$when = new DateTime( 'today 04:00', $tz );
			if ( $when->getTimestamp() <= time() ) {
				$when->modify( '+1 day' );
			}
			wp_schedule_event( $when->getTimestamp(), 'daily', 'hs_events_feed_sync_nightly' );
		}
	} elseif ( $next ) {
		wp_clear_scheduled_hook( 'hs_events_feed_sync_nightly' );
	}
}
// wp-admin only: on the front end this would cost a query on every page view. The switch and Settings also call it.
add_action( 'admin_init', 'hs_efs_schedule' );

function hs_efs_tell( $subject, $body ) {
	$s = hs_efs_settings();
	if ( '' !== $s['email'] && is_email( $s['email'] ) ) {
		wp_mail( $s['email'], '[HeadStart website] ' . $subject, $body . "\n\n" . admin_url( 'edit.php?post_type=' . hs_efs_post_type() . '&page=hs-events-sheet-sync' ) );
	}
}

function hs_efs_run_nightly() {
	$s = hs_efs_settings();
	if ( ! hs_efs_is_on() || '' === hs_efs_feed_url() ) {
		return;
	}
	$got = hs_efs_fetch( hs_efs_feed_url() );
	$res = $got['ok'] ? hs_efs_check( $got['text'] ) : array( 'ok' => false, 'error' => $got['error'] );
	if ( ! $res['ok'] ) {
		hs_efs_record( array( 'who' => 'nightly', 'ok' => false, 'msg' => $res['error'] ) );
		hs_efs_tell( 'Calendar sync did not run', "Last night's calendar sync changed nothing.\n\nReason: " . $res['error'] );
		return;
	}
	$plan = $res['plan'];
	$cap  = hs_efs_removal_cap( $plan['upcoming_managed'] );
	$hold = count( $plan['remove'] ) > $cap;
	$done = hs_efs_apply( $plan, ! $hold );
	$msg  = $hold ? count( $plan['remove'] ) . ' removals held (the nightly limit is ' . $cap . '). Check and apply them by hand.' : '';
	if ( $done['errors'] ) {
		$msg = trim( $msg . ' ' . count( $done['errors'] ) . ' could not be written: ' . implode( '; ', array_slice( $done['errors'], 0, 3 ) ) );
	}
	$bad_n = count( $res['parsed']['skipped'] );
	hs_efs_record( array( 'who' => 'nightly', 'ok' => ! $hold && ! $done['errors'], 'msg' => trim( $msg . ( $bad_n ? ' ' . $bad_n . ' feed row(s) with a problem left as they are.' : '' ) ), 'add' => $done['add'], 'upd' => $done['upd'], 'rem' => $done['rem'], 'held' => $hold ? count( $plan['remove'] ) : 0 ), $res['parsed']['total'] );
	$bad = $res['parsed']['skipped'];
	if ( $bad ) {
		$msg = trim( $msg . ' ' . count( $bad ) . ' feed row' . ( 1 === count( $bad ) ? ' has' : 's have' ) . ' a problem and ' . ( 1 === count( $bad ) ? 'was' : 'were' ) . ' left as ' . ( 1 === count( $bad ) ? 'it is' : 'they are' ) . ': line ' . $bad[0]['line'] . ', ' . $bad[0]['why'] . '.' );
	}
	if ( '' !== $msg ) {
		hs_efs_tell( 'Calendar sync needs a look', $msg );
	}
}
add_action( 'hs_events_feed_sync_nightly', 'hs_efs_run_nightly' );

// =====================================================================
// 7. ADMIN PAGE: Events Calendar > Sheet sync
// =====================================================================

add_action( 'admin_menu', function () {
	add_submenu_page( 'edit.php?post_type=' . hs_efs_post_type(), 'Sheet sync', 'Sheet sync', 'manage_options', 'hs-events-sheet-sync', 'hs_efs_admin_page' );
} );

/** All Events > "From the sheet": show only the posts the sync looks after. */
add_action( 'pre_get_posts', function ( $q ) {
	global $pagenow;
	if ( ! is_admin() || 'edit.php' !== $pagenow || ! $q->is_main_query() || empty( $_GET['hs_efs_only'] ) ) {
		return;
	}
	if ( hs_efs_post_type() !== $q->get( 'post_type' ) ) {
		return;
	}
	$mq   = $q->get( 'meta_query' );
	$mq   = is_array( $mq ) ? $mq : array();
	$mq[] = array( 'key' => '_hs_feed_event_id', 'compare' => 'EXISTS' );
	$q->set( 'meta_query', $mq );
}, 99 );

/** A notice on the Events screens when last night's run refused or held removals. */
add_action( 'admin_notices', function () {
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $screen || hs_efs_post_type() !== $screen->post_type || ! current_user_can( 'manage_options' ) ) {
		return;
	}
	if ( isset( $_GET['page'] ) && 'hs-events-sheet-sync' === $_GET['page'] ) {
		return;
	}
	$log = hs_efs_log();
	foreach ( $log['runs'] as $run ) {
		if ( 'nightly' !== $run['who'] ) {
			continue;
		}
		if ( ! $run['ok'] ) {
			echo '<div class="notice notice-warning"><p><strong>Calendar sync:</strong> the last nightly run (' . esc_html( wp_date( 'D j M, H:i', $run['t'] ) ) . ') needs a look. ' . esc_html( $run['msg'] ) . ' <a href="' . esc_url( admin_url( 'edit.php?post_type=' . hs_efs_post_type() . '&page=hs-events-sheet-sync' ) ) . '">Open Sheet sync</a></p></div>';
		}
		break; // only the newest nightly run matters
	}
} );

/** How many events one press of Apply writes. Live stops a wp-admin request at 60 seconds. */
function hs_efs_batch_size() {
	return 50;
}

function hs_efs_transient_key() {
	return 'hs_efs_file_' . get_current_user_id();
}

function hs_efs_admin_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$settings = hs_efs_settings();
	$notice   = '';
	$result   = null;  // a check to show
	$source   = '';    // 'feed' or 'file'
	$who      = wp_get_current_user()->user_login;

	if ( 'POST' === $_SERVER['REQUEST_METHOD'] && isset( $_POST['hs_efs_action'] ) ) {
		check_admin_referer( 'hs_efs' );
		$action = sanitize_key( $_POST['hs_efs_action'] );

		if ( 'save' === $action ) {
			$url = isset( $_POST['hs_efs_url'] ) ? esc_url_raw( trim( wp_unslash( $_POST['hs_efs_url'] ) ), array( 'https', 'http' ) ) : '';
			$settings['url']     = $url;
			$settings['email']   = isset( $_POST['hs_efs_email'] ) ? sanitize_email( wp_unslash( $_POST['hs_efs_email'] ) ) : '';
			$settings['author']  = get_current_user_id();
			update_option( 'hs_events_feed_settings', $settings, false );
			hs_efs_schedule();
			$notice = '<div class="notice notice-success"><p>Settings saved.</p></div>';

		} elseif ( 'switch' === $action ) {
			$settings['on']     = ( isset( $_POST['hs_efs_on'] ) && '1' === $_POST['hs_efs_on'] ) ? 1 : 0;
			$settings['author'] = get_current_user_id();
			update_option( 'hs_events_feed_settings', $settings, false );
			hs_efs_schedule();
			hs_efs_record( array( 'who' => $who, 'src' => 'switch', 'ok' => true, 'msg' => $settings['on'] ? 'Sync turned on.' : 'Sync turned off.' ) );
			$notice = '<div class="notice notice-success"><p>' . ( $settings['on'] ? 'Sync is on. Check now, then Apply, to bring the events in straight away; otherwise the nightly run does it.' : 'Sync is off. Nothing will change here until it is turned on again.' ) . '</p></div>';

		} elseif ( 'apply' === $action && ! hs_efs_is_on() ) {
			$notice = '<div class="notice notice-error"><p>Sync is off, so nothing was applied. Turn it on at the top of this page first.</p></div>';

		} elseif ( 'check_feed' === $action || 'check_file' === $action || 'apply' === $action ) {
			$source = ( 'check_file' === $action || ( 'apply' === $action && isset( $_POST['hs_efs_source'] ) && 'file' === $_POST['hs_efs_source'] ) ) ? 'file' : 'feed';

			$text  = null;
			$error = '';
			if ( 'check_file' === $action ) {
				if ( empty( $_FILES['hs_efs_file']['tmp_name'] ) || ! is_uploaded_file( $_FILES['hs_efs_file']['tmp_name'] ) ) {
					$error = 'Choose a CSV file first.';
				} elseif ( $_FILES['hs_efs_file']['size'] > 2 * MB_IN_BYTES ) {
					$error = 'That file is over 2 MB, which is too big to be the feed.';
				} else {
					$text = (string) file_get_contents( $_FILES['hs_efs_file']['tmp_name'] );
					set_transient( hs_efs_transient_key(), $text, 30 * MINUTE_IN_SECONDS );
				}
			} elseif ( 'file' === $source ) {
				$text = get_transient( hs_efs_transient_key() );
				if ( false === $text ) {
					$text  = null;
					$error = 'The uploaded file was kept for 30 minutes and has gone. Choose it again.';
				}
			} else {
				$got = hs_efs_fetch( hs_efs_feed_url() );
				if ( $got['ok'] ) {
					$text = $got['text'];
				} else {
					$error = $got['error'];
				}
			}

			if ( null === $text ) {
				$notice = '<div class="notice notice-error"><p>' . esc_html( $error ) . ' Nothing was changed.</p></div>';
			} else {
				$result = hs_efs_check( $text );
				if ( ! $result['ok'] ) {
					$notice = '<div class="notice notice-error"><p><strong>Refused:</strong> ' . esc_html( $result['error'] ) . ' Nothing was changed.</p></div>';
					if ( 'apply' === $action ) {
						hs_efs_record( array( 'who' => $who, 'src' => $source, 'ok' => false, 'msg' => $result['error'] ) );
					}
				} elseif ( 'apply' === $action ) {
					$seen = isset( $_POST['hs_efs_hash'] ) ? sanitize_text_field( wp_unslash( $_POST['hs_efs_hash'] ) ) : '';
					if ( ! hash_equals( $result['hash'], $seen ) ) {
						$notice = '<div class="notice notice-warning"><p>The feed or the events changed since the check, so nothing was applied. This is the new list.</p></div>';
					} else {
						$done = hs_efs_apply( $result['plan'], true, hs_efs_batch_size() );
						hs_efs_record( array( 'who' => $who, 'src' => $source, 'ok' => ! $done['errors'], 'msg' => $done['errors'] ? implode( '; ', array_slice( $done['errors'], 0, 3 ) ) : '', 'add' => $done['add'], 'upd' => $done['upd'], 'rem' => $done['rem'] ), $result['parsed']['total'] );
						$notice = '<div class="notice notice-success"><p><strong>Done:</strong> ' . (int) $done['add'] . ' added, ' . (int) $done['upd'] . ' changed, ' . (int) $done['rem'] . ' moved to the Bin.' . ( $done['errors'] ? ' ' . count( $done['errors'] ) . ' could not be written: ' . esc_html( implode( '; ', array_slice( $done['errors'], 0, 3 ) ) ) : '' ) . '</p></div>';
						if ( $done['left'] > 0 ) {
							// More than one batch: show what is left, worked out afresh, with the button again.
							$notice = str_replace( '</p></div>', ' <strong>' . (int) $done['left'] . ' still to do:</strong> press Apply again below.</p></div>', $notice );
							$result = hs_efs_check( $text );
							if ( ! $result['ok'] ) {
								$result = null;
							}
						} else {
							if ( 'file' === $source ) {
								delete_transient( hs_efs_transient_key() );
							}
							$result = null;
						}
					}
				}
			}
		}
	}

	$log     = hs_efs_log();
	$managed = new WP_Query( array( 'post_type' => hs_efs_post_type(), 'post_status' => array( 'publish', 'draft', 'private', 'pending', 'future' ), 'meta_key' => '_hs_feed_event_id', 'meta_compare' => 'EXISTS', 'posts_per_page' => 1, 'fields' => 'ids' ) );
	$page    = admin_url( 'edit.php?post_type=' . hs_efs_post_type() . '&page=hs-events-sheet-sync' );
	$next    = wp_next_scheduled( 'hs_events_feed_sync_nightly' );
	?>
	<div class="wrap hs-efs">
		<h1>Sheet sync</h1>
		<p style="max-width:760px">Keeps the events here in step with the school calendar sheet's Website feed: events ticked Parents with Status Confirmed. Title, dates, times and campus always come from the sheet, so change those on the sheet, not here. Category, banner and the Featured tick stay as you set them here. Events made by hand are never touched.</p>
		<?php echo $notice; // phpcs:ignore -- built above with esc_html ?>
		<p><strong><?php echo (int) $managed->found_posts; ?></strong> events here come from the sheet.
			<a href="<?php echo esc_url( admin_url( 'edit.php?post_type=' . hs_efs_post_type() . '&hs_v3_date_filter=all&hs_efs_only=1' ) ); ?>">See them in All Events</a></p>

		<?php $is_on = hs_efs_is_on(); $last = null; foreach ( $log['runs'] as $run ) { if ( 'switch' !== $run['src'] ) { $last = $run; break; } } ?>
		<div class="card hs-efs-switch" style="max-width:760px;padding:16px 20px;border-left:4px solid <?php echo $is_on ? '#00a32a' : '#8c8f94'; ?>">
			<form method="post" action="<?php echo esc_url( $page ); ?>" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
				<?php wp_nonce_field( 'hs_efs' ); ?>
				<input type="hidden" name="hs_efs_action" value="switch">
				<input type="hidden" name="hs_efs_on" value="<?php echo $is_on ? '0' : '1'; ?>">
				<h2 style="margin:0">Sync is <?php echo $is_on ? 'ON' : 'OFF'; ?></h2>
				<button class="button <?php echo $is_on ? '' : 'button-primary'; ?>"><?php echo $is_on ? 'Turn sync off' : 'Turn sync on'; ?></button>
			</form>
			<p style="margin-bottom:0"><?php if ( $is_on ) : ?>
				Runs every night at 04:00 (Bangkok). <?php echo $next ? 'Next run: ' . esc_html( wp_date( 'D j M, H:i', $next, new DateTimeZone( 'Asia/Bangkok' ) ) ) . '.' : ( '' === hs_efs_feed_url() ? 'Not scheduled: there is no feed address.' : 'Not scheduled yet.' ); ?>
				A nightly run changes nothing when the feed looks wrong, and never moves more than <?php echo (int) hs_efs_removal_cap( 0 ); ?> events (or 15%) to the Bin without you.
			<?php else : ?>
				Not scheduled. While sync is off nothing here changes: there is no nightly run and no Apply. Check now still works, so you can read the list first.
			<?php endif; ?>
			<?php if ( $last ) : ?><br>Last run: <?php echo esc_html( wp_date( 'D j M Y, H:i', $last['t'], new DateTimeZone( 'Asia/Bangkok' ) ) . ', ' . $last['who'] ); ?>.<?php endif; ?></p>
		</div>

		<?php if ( $result && $result['ok'] ) { hs_efs_render_plan( $result, $source, $page ); } ?>

		<div class="card" style="max-width:760px;padding:16px 20px">
			<h2 style="margin-top:0">Check</h2>
			<p>A check only lists what would change. Nothing changes until you press Apply under the list.</p>
			<form method="post" action="<?php echo esc_url( $page ); ?>" style="margin-bottom:14px">
				<?php wp_nonce_field( 'hs_efs' ); ?>
				<input type="hidden" name="hs_efs_action" value="check_feed">
				<button class="button button-primary" <?php disabled( '' === hs_efs_feed_url() ); ?>>Check now</button>
				<?php if ( '' === hs_efs_feed_url() ) : ?><span class="description">Set the feed address below first, or check a file.</span><?php endif; ?>
			</form>
			<form method="post" action="<?php echo esc_url( $page ); ?>" enctype="multipart/form-data">
				<?php wp_nonce_field( 'hs_efs' ); ?>
				<input type="hidden" name="hs_efs_action" value="check_file">
				<label for="hs_efs_file"><strong>Check a file instead</strong> (a CSV in the feed's format)</label><br>
				<input type="file" id="hs_efs_file" name="hs_efs_file" accept=".csv,text/csv" required>
				<button class="button">Check this file</button>
			</form>
		</div>

		<div class="card" style="max-width:760px;padding:16px 20px">
			<h2 style="margin-top:0">Settings</h2>
			<form method="post" action="<?php echo esc_url( $page ); ?>">
				<?php wp_nonce_field( 'hs_efs' ); ?>
				<input type="hidden" name="hs_efs_action" value="save">
				<table class="form-table" role="presentation"><tbody>
					<tr><th scope="row"><label for="hs_efs_url">Feed address</label></th>
						<td><input type="url" class="large-text code" id="hs_efs_url" name="hs_efs_url" value="<?php echo esc_attr( $settings['url'] ); ?>" placeholder="https://docs.google.com/spreadsheets/d/e/…/pub?gid=…&amp;single=true&amp;output=csv">
						<p class="description">The sheet's Website feed tab, published to the web as CSV.
						<?php if ( '' !== hs_efs_default_url() ) : ?>
							Leave empty to use the built-in address: <code style="word-break:break-all"><?php echo esc_html( hs_efs_default_url() ); ?></code><br>
							<strong>In use now: <?php echo '' !== $settings['url'] ? 'the address in the box (it overrides the built-in one)' : 'the built-in address'; ?>.</strong>
						<?php endif; ?></p></td></tr>
					<tr><th scope="row"><label for="hs_efs_email">Email problems to</label></th>
						<td><input type="email" class="regular-text" id="hs_efs_email" name="hs_efs_email" value="<?php echo esc_attr( $settings['email'] ); ?>">
						<p class="description">Optional. Sent only when a nightly run refuses or holds removals.</p></td></tr>
				</tbody></table>
				<button class="button button-primary">Save settings</button>
			</form>
		</div>

		<h2>Last runs</h2>
		<?php if ( ! $log['runs'] ) : ?>
			<p>No runs yet.</p>
		<?php else : ?>
			<table class="widefat striped" style="max-width:960px"><thead><tr><th>When</th><th>Who</th><th>From</th><th>Added</th><th>Changed</th><th>To the Bin</th><th>Result</th></tr></thead><tbody>
			<?php foreach ( $log['runs'] as $run ) : ?>
				<tr><td><?php echo esc_html( wp_date( 'D j M Y, H:i', $run['t'], new DateTimeZone( 'Asia/Bangkok' ) ) ); ?></td>
					<td><?php echo esc_html( $run['who'] ); ?></td><td><?php echo esc_html( $run['src'] ); ?></td>
					<td><?php echo (int) $run['add']; ?></td><td><?php echo (int) $run['upd']; ?></td><td><?php echo (int) $run['rem']; ?></td>
					<td><?php echo $run['ok'] ? 'OK' : '<strong>Needs a look.</strong>'; ?> <?php echo esc_html( $run['msg'] ); ?></td></tr>
			<?php endforeach; ?>
			</tbody></table>
			<p class="description">The last good feed had <?php echo (int) $log['last_total']; ?> events.</p>
		<?php endif; ?>
	</div>
	<?php
}

function hs_efs_field_label( $f ) {
	$labels = array( 'event_title' => 'Title', 'event_start_date' => 'Start date', 'event_end_date' => 'End date', 'is_all_day' => 'All day', 'event_start_time' => 'Start time', 'event_end_time' => 'End time', 'target_campus' => 'Campus', 'event_category' => 'Category', 'event_location' => 'Location', 'event_blurb' => 'Blurb', 'registration_type' => 'Registration' );
	return isset( $labels[ $f ] ) ? $labels[ $f ] : $f;
}

function hs_efs_show_value( $f, $v ) {
	if ( '' === (string) $v ) {
		return '(empty)';
	}
	if ( 'event_start_date' === $f || 'event_end_date' === $f ) {
		return hs_efs_nice_date( $v );
	}
	if ( 'is_all_day' === $f ) {
		return '1' === (string) $v ? 'yes' : 'no';
	}
	return (string) $v;
}

function hs_efs_changes_html( $changes ) {
	$bits = array();
	foreach ( $changes as $f => $pair ) {
		$bits[] = '<strong>' . esc_html( hs_efs_field_label( $f ) ) . ':</strong> ' . esc_html( hs_efs_show_value( $f, $pair[0] ) ) . ' → ' . esc_html( hs_efs_show_value( $f, $pair[1] ) );
	}
	return implode( '<br>', $bits );
}

/** The list a check produces, with the Apply button. */
function hs_efs_render_plan( $result, $source, $page ) {
	$plan   = $result['plan'];
	$parsed = $result['parsed'];
	$cap    = hs_efs_removal_cap( $plan['upcoming_managed'] );
	$campus = array( 'chaofah' => 'Chaofah', 'cherngtalay' => 'Cherngtalay', 'both' => 'Both' );
	$n_upd  = count( $plan['update'] ) + count( $plan['adopt'] );
	?>
	<div class="card" style="max-width:960px;padding:16px 20px;border-left:4px solid #2271b1">
		<h2 style="margin-top:0">What would change</h2>
		<p>From <?php echo 'file' === $source ? 'the file you chose' : 'the feed'; ?>: <?php echo (int) $parsed['total']; ?> events in all.
			<strong><?php echo count( $plan['add'] ); ?></strong> to add,
			<strong><?php echo (int) $n_upd; ?></strong> to change,
			<strong><?php echo count( $plan['remove'] ); ?></strong> to move to the Bin,
			<?php echo (int) $plan['unchanged']; ?> already right. Events that are over are left alone.</p>

		<?php if ( hs_efs_plan_is_empty( $plan ) ) : ?>
			<p><strong>Nothing to do.</strong> The events here already match.</p>
		<?php else : ?>
			<?php if ( count( $plan['remove'] ) > $cap ) : ?>
				<div class="notice notice-warning inline"><p><strong><?php echo count( $plan['remove'] ); ?> events would go to the Bin.</strong> That is more than a nightly run is allowed (<?php echo (int) $cap; ?>). Read the list below before you apply.</p></div>
			<?php endif; ?>
			<?php if ( ! hs_efs_is_on() ) : ?>
				<p><strong>Sync is off, so these changes cannot be applied.</strong> Turn it on at the top of this page, then check again.</p>
			<?php else : ?>
			<form method="post" action="<?php echo esc_url( $page ); ?>">
				<?php wp_nonce_field( 'hs_efs' ); ?>
				<input type="hidden" name="hs_efs_action" value="apply">
				<input type="hidden" name="hs_efs_source" value="<?php echo esc_attr( $source ); ?>">
				<input type="hidden" name="hs_efs_hash" value="<?php echo esc_attr( $result['hash'] ); ?>">
				<?php $n_all = count( $plan['add'] ) + $n_upd + count( $plan['remove'] ); ?>
				<p><button class="button button-primary button-hero"><?php echo $n_all > hs_efs_batch_size() ? 'Apply the next ' . (int) hs_efs_batch_size() : 'Apply these changes'; ?></button>
				<?php if ( $n_all > hs_efs_batch_size() ) : ?><span class="description" style="margin-left:10px"><?php echo (int) $n_all; ?> to do, <?php echo (int) hs_efs_batch_size(); ?> at a time: about <?php echo (int) ceil( $n_all / hs_efs_batch_size() ); ?> presses.</span><?php endif; ?></p>
			</form>
			<?php endif; ?>
		<?php endif; ?>

		<?php if ( $plan['remove'] ) : ?>
			<h3>Move to the Bin (<?php echo count( $plan['remove'] ); ?>): no longer in the feed</h3>
			<table class="widefat striped"><thead><tr><th>Date</th><th>Campus</th><th>Event</th><th>Event ID</th></tr></thead><tbody>
			<?php foreach ( $plan['remove'] as $r ) : ?>
				<tr><td><?php echo esc_html( hs_efs_nice_range( $r['event_start_date'], $r['event_end_date'] ) ); ?></td><td><?php echo esc_html( isset( $campus[ $r['target_campus'] ] ) ? $campus[ $r['target_campus'] ] : $r['target_campus'] ); ?></td><td><?php echo esc_html( $r['title'] ); ?></td><td><?php echo esc_html( $r['event_id'] ); ?></td></tr>
			<?php endforeach; ?>
			</tbody></table>
		<?php endif; ?>

		<?php if ( $n_upd ) : ?>
			<h3>Change (<?php echo (int) $n_upd; ?>)</h3>
			<table class="widefat striped"><thead><tr><th>Event</th><th>What changes</th><th>Event ID</th></tr></thead><tbody>
			<?php foreach ( $plan['update'] as $u ) : ?>
				<tr><td><?php echo esc_html( $u['title'] ); ?></td><td><?php echo $u['restore'] ? '<em>Back in the feed: restored from the Bin.</em><br>' : ''; ?><?php echo hs_efs_changes_html( $u['changes'] ); // phpcs:ignore -- escaped inside ?></td><td><?php echo esc_html( $u['event_id'] ); ?></td></tr>
			<?php endforeach; ?>
			<?php foreach ( $plan['adopt'] as $u ) : ?>
				<tr><td><?php echo esc_html( $u['title'] ); ?></td><td><em>Already here with the same title, date and campus: taken over, not added again.</em><br><?php echo hs_efs_changes_html( $u['changes'] ); // phpcs:ignore -- escaped inside ?></td><td><?php echo esc_html( $u['event_id'] ); ?></td></tr>
			<?php endforeach; ?>
			</tbody></table>
		<?php endif; ?>

		<?php if ( $plan['doubles'] ) : ?>
			<h3>Possible doubles (<?php echo count( $plan['doubles'] ); ?>): not changed</h3>
			<p>These events were made by hand or by the old import, and have the same title and start date as an event in the feed. The sync leaves them alone. Bin them yourself if they show twice.</p>
			<table class="widefat striped"><thead><tr><th>Date</th><th>Campus</th><th>Event</th><th></th></tr></thead><tbody>
			<?php foreach ( $plan['doubles'] as $r ) : ?>
				<tr><td><?php echo esc_html( hs_efs_nice_range( $r['event_start_date'], $r['event_end_date'] ) ); ?></td><td><?php echo esc_html( isset( $campus[ $r['target_campus'] ] ) ? $campus[ $r['target_campus'] ] : $r['target_campus'] ); ?></td><td><?php echo esc_html( $r['title'] ); ?></td><td><a href="<?php echo esc_url( get_edit_post_link( $r['post'] ) ); ?>">Edit</a></td></tr>
			<?php endforeach; ?>
			</tbody></table>
		<?php endif; ?>

		<?php if ( $plan['hand_binned'] ) : ?>
			<h3>In the Bin by hand (<?php echo count( $plan['hand_binned'] ); ?>): left alone</h3>
			<p>These events are still on the sheet, but someone moved them to the Bin here, so the sync leaves them there. To bring one back, restore it from the Bin in All Events. To remove an event for good, untick it on the sheet.</p>
			<table class="widefat striped"><thead><tr><th>Date</th><th>Campus</th><th>Event</th><th>Event ID</th></tr></thead><tbody>
			<?php foreach ( $plan['hand_binned'] as $r ) : ?>
				<tr><td><?php echo esc_html( hs_efs_nice_range( $r['event_start_date'], $r['event_end_date'] ) ); ?></td><td><?php echo esc_html( isset( $campus[ $r['target_campus'] ] ) ? $campus[ $r['target_campus'] ] : $r['target_campus'] ); ?></td><td><?php echo esc_html( $r['title'] ); ?></td><td><?php echo esc_html( $r['event_id'] ); ?></td></tr>
			<?php endforeach; ?>
			</tbody></table>
		<?php endif; ?>

		<?php if ( $parsed['skipped'] ) : ?>
			<h3>Rows with a problem (<?php echo count( $parsed['skipped'] ); ?>): left as they are</h3>
			<p>These rows of the feed have a mistake in them, so they were not read. An event that is already here stays exactly as it is<?php echo $plan['kept'] ? ' (' . count( $plan['kept'] ) . ' here)' : ''; ?>; a new one is not added. Fix the row on the sheet.</p>
			<ul style="list-style:disc;margin-left:20px">
			<?php foreach ( $parsed['skipped'] as $s ) : ?>
				<li>Line <?php echo (int) $s['line']; ?>: <?php echo esc_html( $s['why'] ); ?></li>
			<?php endforeach; ?>
			</ul>
		<?php endif; ?>

		<?php if ( $plan['add'] ) : ?>
			<h3>Add (<?php echo count( $plan['add'] ); ?>)</h3>
			<table class="widefat striped"><thead><tr><th>Date</th><th>Time</th><th>Campus</th><th>Event</th><th>Event ID</th></tr></thead><tbody>
			<?php foreach ( $plan['add'] as $r ) : ?>
				<tr><td><?php echo esc_html( hs_efs_nice_range( $r['event_start_date'], $r['event_end_date'] ) ); ?></td>
					<td><?php echo '1' === $r['is_all_day'] ? 'All day' : esc_html( $r['event_start_time'] . ( '' !== $r['event_end_time'] ? '–' . $r['event_end_time'] : '' ) ); ?></td>
					<td><?php echo esc_html( $campus[ $r['target_campus'] ] ); ?></td><td><?php echo esc_html( $r['event_title'] ); ?></td><td><?php echo esc_html( $r['event_id'] ); ?></td></tr>
			<?php endforeach; ?>
			</tbody></table>
		<?php endif; ?>
	</div>
	<?php
}
