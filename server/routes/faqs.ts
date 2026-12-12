import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.js';
import { authenticate, optionalAuthenticate, requireStaff, AuthenticatedRequest } from '../auth.js';
import { FaqItem } from '../../src/types.js';

const router = Router();

// Public & Staff FAQ listing
router.get('/', optionalAuthenticate, (req: AuthenticatedRequest, res) => {
  const store = db.getData();
  const isStaff = req.role === 'admin' || req.role === 'manager';

  const sorted = [...(store.faqs || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  if (isStaff) {
    return res.json({ faqs: sorted });
  }

  // For public visitors: hide private askedByEmail addresses while exposing answered FAQs and pending community questions cleanly
  const publicFaqs = sorted.map(({ askedByEmail: _omit, ...rest }) => rest);
  res.json({ faqs: publicFaqs });
});

// Submit a new customer question to admins
router.post('/', optionalAuthenticate, (req: AuthenticatedRequest, res) => {
  const { question, category, askedByName, askedByEmail } = req.body || {};

  const cleanQuestion = typeof question === 'string' ? question.trim() : '';
  if (cleanQuestion.length < 5 || cleanQuestion.length > 1000) {
    return res.status(400).json({
      error: 'Please enter a clear question between 5 and 1000 characters.',
    });
  }

  const cleanName =
    typeof askedByName === 'string' && askedByName.trim()
      ? askedByName.trim().slice(0, 120)
      : req.user?.name || 'Boutique Patron';

  const cleanEmail =
    typeof askedByEmail === 'string' && askedByEmail.trim()
      ? askedByEmail.trim().toLowerCase().slice(0, 180)
      : req.user?.email;

  const cleanCategory =
    typeof category === 'string' && category.trim()
      ? category.trim().slice(0, 60)
      : 'General Concierge';

  const newFaq: FaqItem = {
    id: `faq-${crypto.randomUUID()}`,
    question: cleanQuestion,
    category: cleanCategory,
    askedByName: cleanName,
    askedByEmail: cleanEmail,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  const store = db.getData();
  store.faqs.unshift(newFaq);
  db.save();

  const { askedByEmail: _omit, ...publicFaq } = newFaq;
  res.status(201).json({
    faq: publicFaq,
    message: 'Your question has been submitted to our administrators for review.',
  });
});

// Admin / Staff: Reply to or edit an FAQ answer
router.put('/:id/reply', authenticate, requireStaff, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const { answer, question, category } = req.body || {};

  const cleanAnswer = typeof answer === 'string' ? answer.trim() : '';
  if (!cleanAnswer) {
    return res.status(400).json({ error: 'An answer is required before publishing.' });
  }

  const store = db.getData();
  const faq = store.faqs.find(f => f.id === id);
  if (!faq) {
    return res.status(404).json({ error: 'FAQ entry not found.' });
  }

  if (typeof question === 'string' && question.trim()) {
    faq.question = question.trim().slice(0, 1000);
  }
  if (typeof category === 'string' && category.trim()) {
    faq.category = category.trim().slice(0, 60);
  }

  faq.answer = cleanAnswer.slice(0, 3000);
  faq.status = 'Answered';
  faq.repliedBy = req.user?.name || 'Kagzi Concierge Admin';
  faq.repliedAt = new Date().toISOString();

  db.save();
  res.json({
    faq,
    message: 'FAQ answer published live to storefront.',
  });
});

// Admin / Staff: Delete an FAQ entry
router.delete('/:id', authenticate, requireStaff, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const store = db.getData();
  const idx = store.faqs.findIndex(f => f.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'FAQ entry not found.' });
  }

  store.faqs.splice(idx, 1);
  db.save();
  res.json({ message: 'FAQ entry deleted.' });
});

export default router;
