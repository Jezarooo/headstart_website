<?php
/**
 * Tests for the plain-PHP part of Events-Calendar--Feed-Sync (reading the feed, working out the changes).
 * Run: php work/events-feed-sync/tests/run.php [path/to/website-feed-sample.csv]
 */

require dirname( __DIR__, 3 ) . '/Site-Scripts/php/events-calendar-feed-sync.code-snippets.php';

$pass = 0;
$fail = 0;
function check( $name, $ok ) {
	global $pass, $fail;
	if ( $ok ) {
		$pass++;
	} else {
		$fail++;
		echo "FAIL: $name\n";
	}
}

$HEAD = implode( ',', hs_efs_columns() );
function csv( $lines ) {
	global $HEAD;
	return $HEAD . "\n" . implode( "\n", $lines ) . "\n";
}
function row( $id, $title, $start, $end, $campus = 'chaofah', $allday = '1', $st = '', $et = '', $loc = '' ) {
	return "$id,\"$title\",$start,$end,$allday,$st,$et,,$loc,,none,$campus";
}
function post( $id, $eid, $title, $start, $end, $campus = 'chaofah', $extra = array() ) {
	return array_merge( array(
		'ID' => $id, 'status' => 'publish', 'event_id' => $eid, 'event_title' => $title,
		'event_start_date' => $start, 'event_end_date' => $end, 'is_all_day' => '1',
		'event_start_time' => '', 'event_end_time' => '', 'target_campus' => $campus,
		'event_category' => '', 'event_location' => '', 'event_blurb' => '', 'registration_type' => 'none',
	), $extra );
}
$TODAY = '20261221';

// ---- reading the feed ----
$p = hs_efs_parse_csv( '' );
check( 'empty feed refused', ! $p['ok'] );
$p = hs_efs_parse_csv( "<!DOCTYPE html><html><body>Sign in</body></html>" );
check( 'web page refused', ! $p['ok'] );
$p = hs_efs_parse_csv( "event_title,event_start_date\nA,20270101\n" );
check( 'wrong heading row refused', ! $p['ok'] && false !== strpos( $p['error'], 'heading row' ) );
$p = hs_efs_parse_csv( $HEAD . "\n" );
check( 'no rows refused', ! $p['ok'] );
$p = hs_efs_parse_csv( "\xEF\xBB\xBF" . csv( array( row( 'A1', 'Sports Day', '20270110', '20270110' ) ) ) );
check( 'BOM accepted', $p['ok'] && 1 === $p['total'] );
$p = hs_efs_parse_csv( str_replace( "\n", "\r\n", csv( array( row( 'A1', 'Sports  Day ', '20270110', '' ), '' ) ) ) );
check( 'CRLF and blank line accepted', $p['ok'] && 1 === $p['total'] );
check( 'title spaces tidied', 'Sports Day' === $p['rows']['A1']['event_title'] );
check( 'empty end date becomes start', '20270110' === $p['rows']['A1']['event_end_date'] );
$p = hs_efs_parse_csv( csv( array( row( 'A1', 'Trip, to ""the"" zoo', '20270110', '20270111' ) ) ) );
check( 'comma and quotes in a quoted title', $p['ok'] && 'Trip, to "the" zoo' === $p['rows']['A1']['event_title'] );
$p = hs_efs_parse_csv( csv( array( row( 'A1', 'One', '20270110', '20270110' ), row( 'A1', 'Two', '20270111', '20270111' ) ) ) );
check( 'duplicate id refused', ! $p['ok'] && false !== strpos( $p['error'], 'A1' ) );

$bad = array(
	row( '', 'No id', '20270110', '20270110' ),
	row( 'B2', '', '20270110', '20270110' ),
	row( 'B3', 'Bad date', '2027-01-10', '20270110' ),
	row( 'B4', 'Not a day', '20270230', '20270230' ),
	row( 'B5', 'Backwards', '20270112', '20270110' ),
);
$p = hs_efs_parse_csv( csv( array_merge( array( row( 'A1', 'Good', '20270110', '20270110' ) ), $bad ) ) );
check( '5 bad rows: skipped, feed still accepted', $p['ok'] && 1 === $p['total'] && 5 === count( $p['skipped'] ) );
$bad[] = row( 'B6', 'Bad campus', '20270110', '20270110', 'HSC' );
$p = hs_efs_parse_csv( csv( array_merge( array( row( 'A1', 'Good', '20270110', '20270110' ) ), $bad ) ) );
check( '6 bad rows: refused', ! $p['ok'] );
$p = hs_efs_parse_csv( csv( array( row( 'A1', 'Bad time', '20270110', '20270110', 'both', '0', '8:00' ), row( 'A2', 'Bad flag', '20270110', '20270110', 'both', 'yes' ), 'A3,too,few' ) ) );
check( 'bad time, flag and column count skipped', 3 === count( $p['skipped'] ) && 0 === $p['total'] );

check( '80% rule: 456 of 570 passes', ! hs_efs_too_short( 456, 570 ) );
check( '80% rule: 455 of 570 refused', hs_efs_too_short( 455, 570 ) );
check( '80% rule: no earlier run', ! hs_efs_too_short( 3, 0 ) );

// ---- working out the changes ----
$rows = hs_efs_parse_csv( csv( array(
	row( 'OLD', 'Autumn Fair', '20261101', '20261101' ),                    // over
	row( 'NEW', 'Sports Day', '20270110', '20270110', 'both', '0', '08:00', '12:00', 'Astro Pitch' ),
	row( 'SAME', 'First Day of Term 2', '20270104', '20270104', 'both' ),
	row( 'CHG', 'Parents Evening (moved)', '20270212', '20270212', 'cherngtalay' ),
	row( 'BACK', 'Book Week', '20270301', '20270305' ),
	row( 'ADOPT', 'Swimming Gala', '20270320', '20270320', 'chaofah' ),
	row( 'HOL', 'School Holidays', '20261214', '20270101', 'both' ),
	row( 'PASTNOW', 'Moved Earlier', '20261201', '20261201' ),
) ) )['rows'];

$posts = array(
	post( 1, 'SAME', 'First Day of Term 2', '20270104', '20270104', 'both', array( 'event_category' => 'academic', 'event_blurb' => 'By hand' ) ),
	post( 2, 'CHG', 'Parents Evening', '20270210', '20270210', 'cherngtalay', array( 'event_location' => 'Hall' ) ),
	post( 3, 'BACK', 'Book Week', '20270301', '20270305', 'chaofah', array( 'status' => 'trash', 'sync_binned' => true ) ), // binned by the sync
	post( 4, 'GONE', 'Cancelled Trip', '20270401', '20270402' ),
	post( 5, 'GONEPAST', 'Old Managed Event', '20261001', '20261001' ),
	post( 6, '', 'Swimming Gala', '20270320', '20270320', 'chaofah' ),               // hand-made, same key
	post( 7, '', 'School Holidays', '20261214', '20270101', 'chaofah' ),             // July import
	post( 8, '', 'School Holidays', '20261214', '20270101', 'cherngtalay' ),         // July import
	post( 9, '', 'Hand Made Only', '20270501', '20270501' ),
	post( 10, 'PASTNOW', 'Moved Earlier', '20270115', '20270115' ),                  // sheet moved it into the past
	post( 11, 'GONEBIN', 'Already Binned', '20270601', '20270601', 'chaofah', array( 'status' => 'trash' ) ),
	post( 12, 'OLD', 'Autumn Fair (old title)', '20261101', '20261101' ),            // over on both sides
);
$plan = hs_efs_plan( $rows, $posts, $TODAY );

$ids = function ( $list, $k = 'event_id' ) { return array_map( function ( $x ) use ( $k ) { return $x[ $k ]; }, $list ); };
check( 'add: NEW and HOL only', array( 'NEW', 'HOL' ) === $ids( $plan['add'] ) );
check( 'past feed row with no post is not added', ! in_array( 'OLD', $ids( $plan['add'] ), true ) );
check( 'unchanged counted (SAME)', 1 === $plan['unchanged'] );
check( 'hand-set category and blurb do not count as changes', ! in_array( 'SAME', $ids( $plan['update'] ), true ) );
$upd = array();
foreach ( $plan['update'] as $u ) { $upd[ $u['event_id'] ] = $u; }
check( 'update: CHG, BACK, PASTNOW', array( 'BACK', 'CHG', 'PASTNOW' ) === ( function ( $a ) { sort( $a ); return $a; } )( array_keys( $upd ) ) );
check( 'CHG changes title and both dates only', array( 'event_title', 'event_start_date', 'event_end_date' ) === array_keys( $upd['CHG']['changes'] ) );
check( 'CHG keeps its hand-set location (feed empty)', ! isset( $upd['CHG']['changes']['event_location'] ) );
check( 'BACK (binned by the sync) is restored from the Bin', true === $upd['BACK']['restore'] && ! $upd['BACK']['changes'] );
check( 'event moved into the past still updates its upcoming post', isset( $upd['PASTNOW']['changes']['event_start_date'] ) );
check( 'past on both sides untouched', ! isset( $upd['OLD'] ) );
check( 'adopt the one matching hand-made post', 1 === count( $plan['adopt'] ) && 6 === $plan['adopt'][0]['post'] && 'ADOPT' === $plan['adopt'][0]['event_id'] );
check( 'remove: only GONE', array( 'GONE' ) === $ids( $plan['remove'] ) && 4 === $plan['remove'][0]['post'] );
check( 'doubles: the two July School Holidays posts', array( 7, 8 ) === $ids( $plan['doubles'], 'post' ) );
$touched = array_merge( $ids( $plan['update'], 'post' ), $ids( $plan['adopt'], 'post' ), $ids( $plan['remove'], 'post' ) );
check( 'unmanaged posts 7, 8, 9 never touched', ! array_intersect( array( 7, 8, 9 ), $touched ) );
check( 'upcoming managed count (1, 2, 4, 10)', 4 === $plan['upcoming_managed'] );

// optional field with a value in the feed wins
$d = hs_efs_diff( $rows['NEW'], post( 20, 'NEW', 'Sports Day', '20270110', '20270110', 'both', array( 'is_all_day' => '0', 'event_start_time' => '08:00', 'event_end_time' => '12:00', 'event_location' => 'Sports Hall' ) ) );
check( 'feed location replaces a different one', array( 'event_location' ) === array_keys( $d ) && 'Astro Pitch' === $d['event_location'][1] );
$d = hs_efs_diff( $rows['SAME'], post( 21, 'SAME', 'First Day of Term 2', '20270104', '20270104', 'both', array( 'is_all_day' => 1 ) ) );
check( 'is_all_day stored as number 1 is not a change', array() === $d );

// two same-key hand-made posts: no adoption, add instead
$plan2 = hs_efs_plan( array( 'ADOPT' => $rows['ADOPT'] ), array( post( 6, '', 'Swimming Gala', '20270320', '20270320' ), post( 60, '', 'swimming gala', '20270320', '20270320' ) ), $TODAY );
check( 'two candidates: not adopted, added, both listed as doubles', 0 === count( $plan2['adopt'] ) && 1 === count( $plan2['add'] ) && 2 === count( $plan2['doubles'] ) );

// same plan twice = same fingerprint; a change = a different one
check( 'fingerprint is stable', hs_efs_plan_hash( $plan ) === hs_efs_plan_hash( hs_efs_plan( $rows, $posts, $TODAY ) ) );
$rows3 = $rows; $rows3['NEW']['event_title'] = 'Sports Day 2';
check( 'fingerprint changes with the feed', hs_efs_plan_hash( $plan ) !== hs_efs_plan_hash( hs_efs_plan( $rows3, $posts, $TODAY ) ) );

// applying the plan and checking again gives nothing to do
check( 'empty plan detected', hs_efs_plan_is_empty( hs_efs_plan( array( 'SAME' => $rows['SAME'] ), array( $posts[0] ), $TODAY ) ) );

check( 'removal cap: floor of 10', 10 === hs_efs_removal_cap( 40 ) );
check( 'removal cap: 15% of 325 = 49', 49 === hs_efs_removal_cap( 325 ) );

// ---- the real sample file ----
// ---- review fixes: skipped rows and hand-binned posts ----
$fp = hs_efs_parse_csv( csv( array(
	row( 'OK1', 'Fine Event', '20270301', '20270301' ),
	row( 'BAD1', 'Typo In Date', '2027-03-02', '20270302' ),
	row( 'HB', 'Binned By Hand', '20270303', '20270303' ),
	row( 'SB', 'Binned By Sync', '20270304', '20270304' ),
) ) );
check( 'bad row: feed still accepted, row skipped', $fp['ok'] && 1 === count( $fp['skipped'] ) );
check( 'bad row: its event_id is recorded', array( 'BAD1' => true ) === $fp['skipped_ids'] );
$fposts = array(
	post( 21, 'OK1', 'Fine Event', '20270301', '20270301' ),
	post( 22, 'BAD1', 'Typo In Date', '20270302', '20270302' ),
	post( 23, 'HB', 'Binned By Hand', '20270303', '20270303', 'chaofah', array( 'status' => 'trash' ) ),
	post( 24, 'SB', 'Binned By Sync', '20270304', '20270304', 'chaofah', array( 'status' => 'trash', 'sync_binned' => true ) ),
	post( 25, 'LEFT', 'Really Gone', '20270305', '20270305' ),
);
$fplan = hs_efs_plan( $fp['rows'], $fposts, $TODAY, $fp['skipped_ids'] );
check( 'bad row: its event is not binned', array( 'LEFT' ) === $ids( $fplan['remove'] ) );
check( 'bad row: its event is listed as kept', array( 'BAD1' ) === $ids( $fplan['kept'] ) );
check( 'without the skipped ids the old bug shows (guards the test)', in_array( 'BAD1', $ids( hs_efs_plan( $fp['rows'], $fposts, $TODAY )['remove'] ), true ) );
check( 'hand-binned post still in the feed is not restored', array( 'SB' ) === $ids( $fplan['update'] ) && array( 'HB' ) === $ids( $fplan['hand_binned'] ) );
check( 'sync-binned post is restored when its row is back', true === $fplan['update'][0]['restore'] );
check( 'hand-binned post does not make the plan non-empty', hs_efs_plan_is_empty( hs_efs_plan( array( 'HB' => $fp['rows']['HB'] ), array( $fposts[2] ), $TODAY ) ) );

$sample = isset( $argv[1] ) ? $argv[1] : getenv( 'HOME' ) . '/Desktop/Projects/School Calendar/preview/website-feed-sample.csv';
if ( is_readable( $sample ) ) {
	$p = hs_efs_parse_csv( file_get_contents( $sample ) );
	check( 'sample: accepted', $p['ok'] );
	check( 'sample: 570 events, none skipped', 570 === $p['total'] && ! $p['skipped'] );
	$pl = hs_efs_plan( $p['rows'], array(), $TODAY );
	check( 'sample: 325 to add on 21 Dec 2026', 325 === count( $pl['add'] ) );
	echo 'sample: ' . $p['total'] . ' rows, ' . count( $pl['add'] ) . " to add\n";
} else {
	echo "sample file not found, skipped: $sample\n";
}

echo "$pass passed, $fail failed\n";
exit( $fail ? 1 : 0 );
