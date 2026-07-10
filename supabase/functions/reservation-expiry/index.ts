// supabase/functions/reservation-expiry/index.ts
// Scheduled Edge Function (call hourly via pg_cron or Supabase Cron).
// Two jobs:
//   Job A — expire overdue "available" reservations (expires_at < NOW())
//             and advance the queue for affected books.
//   Job B — send 6-hour expiry warning to "available" reservations
//             whose expires_at is within the next 6 hours and haven't
//             already received the warning.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (_req: Request) => {
  const results: Record<string, unknown> = {};

  // ─── Job A: Expire overdue available reservations ─────────────────────────
  const { data: expired, error: expireQueryErr } = await supabase
    .from('reservations')
    .select('id, book_id, student_id, queue_position')
    .eq('status', 'available')
    .lt('expires_at', new Date().toISOString());

  if (expireQueryErr) {
    results.expireError = expireQueryErr.message;
  } else {
    let expiredCount = 0;
    for (const r of expired ?? []) {
      // Mark expired
      const { error: updateErr } = await supabase
        .from('reservations')
        .update({ status: 'expired' })
        .eq('id', r.id);

      if (updateErr) {
        console.error(`Failed to expire reservation ${r.id}:`, updateErr.message);
        continue;
      }
      expiredCount++;

      // Recalculate queue positions for the book
      await supabase.rpc('recalculate_queue_positions', {
        p_book_id: r.book_id,
        p_cancelled_position: r.queue_position,
      });

      // Advance the reservation queue (notifies the next student)
      await supabase.rpc('advance_reservation_queue', {
        p_book_id: r.book_id,
      });

      // Notify the student their reservation expired
      await supabase.from('notifications').insert({
        user_id: r.student_id,
        title: 'Reservation Expired',
        description:
          'Your reservation window has expired. The book has been offered to the next person in the queue.',
        type: 'reservation_expired',
      });
    }
    results.expiredReservations = expiredCount;
  }

  // ─── Job B: 6-hour expiry warning ─────────────────────────────────────────
  const sixHoursFromNow = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();

  const { data: nearExpiry, error: nearQueryErr } = await supabase
    .from('reservations')
    .select('id, student_id, expires_at, book:books(title)')
    .eq('status', 'available')
    .gt('expires_at', new Date().toISOString()) // not yet expired
    .lt('expires_at', sixHoursFromNow)           // expires within 6 hours
    .is('notified_at', null);                    // hasn't received the warning yet

  if (nearQueryErr) {
    results.warningError = nearQueryErr.message;
  } else {
    let warnCount = 0;
    for (const r of nearExpiry ?? []) {
      // Send warning notification
      const { error: notifErr } = await supabase.from('notifications').insert({
        user_id: r.student_id,
        title: 'Reservation Expiring Soon',
        description: `Your reservation for "${(r.book as any)?.title}" expires in less than 6 hours. Request it now before you lose your spot!`,
        type: 'reservation_expiry_warning',
      });

      if (notifErr) {
        console.error(`Failed to send warning for reservation ${r.id}:`, notifErr.message);
        continue;
      }
      warnCount++;

      // Mark notified_at so we don't send the warning again
      await supabase
        .from('reservations')
        .update({ notified_at: new Date().toISOString() })
        .eq('id', r.id);
    }
    results.warningsSent = warnCount;
  }

  return new Response(JSON.stringify({ ok: true, ...results }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
