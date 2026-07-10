// supabase/functions/due-date-reminders/index.ts
// Scheduled daily at 08:00 AM via Supabase Cron.
// Sends due-date reminders and marks overdue transactions.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

Deno.serve(async (_req: Request) => {
  const results: Record<string, unknown> = {};

  // ─── 1. Mark active transactions as overdue ────────────────────────────────
  const { error: overdueErr } = await supabase
    .from('borrow_transactions')
    .update({ status: 'overdue' })
    .eq('status', 'active')
    .lt('due_date', new Date().toISOString());

  results.overdueMarkError = overdueErr?.message ?? null;

  // ─── 2. Fetch all active + overdue transactions with book + student data ───
  const { data: transactions, error: txErr } = await supabase
    .from('borrow_transactions')
    .select('id, student_id, book_id, due_date, status, book:books(title)')
    .in('status', ['active', 'renewal_requested', 'overdue'])
    .is('return_date', null);

  if (txErr || !transactions) {
    results.fetchError = txErr?.message;
    return new Response(JSON.stringify({ ok: false, ...results }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let remindersSent = 0;
  let overdueNotifsSent = 0;
  let librarianSummaryCount = 0;

  // Per-transaction checks
  for (const tx of transactions) {
    const dueDate = new Date(tx.due_date);
    dueDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((dueDate.getTime() - today.getTime()) / 86400000);
    const bookTitle = (tx.book as any)?.title ?? 'Your book';

    let notifType: string | null = null;
    let notifTitle = '';
    let notifDesc = '';

    if (diffDays === 3 && tx.status !== 'overdue') {
      notifType = 'due_reminder_3';
      notifTitle = '📅 Return Reminder';
      notifDesc = `"${bookTitle}" is due in 3 days. Submit a return or renewal request.`;
    } else if (diffDays === 1 && tx.status !== 'overdue') {
      notifType = 'due_reminder_1';
      notifTitle = '⚠️ Due Tomorrow';
      notifDesc = `"${bookTitle}" is due tomorrow. Please act soon.`;
    } else if (diffDays === 0 && tx.status !== 'overdue') {
      notifType = 'due_reminder_0';
      notifTitle = '🔴 Due Today';
      notifDesc = `"${bookTitle}" is due today. Return it or request a renewal immediately.`;
    } else if (diffDays < 0 && tx.status === 'overdue') {
      notifType = 'overdue';
      notifTitle = '🔥 Book Overdue';
      notifDesc = `"${bookTitle}" was due on ${dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} and is now overdue. Return it as soon as possible.`;
    }

    if (!notifType) continue;

    // Deduplication: skip if same type sent today for this student+title
    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('user_id', tx.student_id)
      .eq('type', notifType)
      .gte('created_at', today.toISOString())
      .ilike('description', `%${bookTitle}%`)
      .limit(1)
      .maybeSingle();

    if (existing) continue;

    const { error: insertErr } = await supabase.from('notifications').insert({
      user_id: tx.student_id,
      title: notifTitle,
      description: notifDesc,
      type: notifType,
    });

    if (!insertErr) {
      if (notifType === 'overdue') overdueNotifsSent++;
      else remindersSent++;
    }
  }

  results.remindersSent = remindersSent;
  results.overdueNotifsSent = overdueNotifsSent;

  // ─── 3. Librarian daily summary: books due today ───────────────────────────
  const dueTodayCount = transactions.filter(tx => {
    const dueDate = new Date(tx.due_date);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate.getTime() === today.getTime() && tx.status !== 'overdue';
  }).length;

  const overdueCount = transactions.filter(tx => tx.status === 'overdue').length;

  if (dueTodayCount > 0 || overdueCount > 0) {
    // Find all librarians
    const { data: librarians } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'librarian');

    for (const lib of librarians ?? []) {
      const inserts = [];

      if (dueTodayCount > 0) {
        inserts.push({
          user_id: lib.id,
          title: '📅 Books Due Today',
          description: `${dueTodayCount} book${dueTodayCount !== 1 ? 's' : ''} are due today. Review the Returns dashboard.`,
          type: 'books_due_today',
        });
      }

      if (overdueCount > 0) {
        inserts.push({
          user_id: lib.id,
          title: '🔥 Overdue Books',
          description: `${overdueCount} book${overdueCount !== 1 ? 's' : ''} are now overdue. Review the Overdue section.`,
          type: 'overdue_alert',
        });
      }

      if (inserts.length > 0) {
        await supabase.from('notifications').insert(inserts);
        librarianSummaryCount += inserts.length;
      }
    }
  }

  results.librarianSummariesSent = librarianSummaryCount;

  return new Response(JSON.stringify({ ok: true, ...results }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
