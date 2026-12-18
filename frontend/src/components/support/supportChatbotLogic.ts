export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: Date;
}

export const CHAT_WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hello! I can help with requisitions, stock, payments, and account questions. Type your question below.',
  at: new Date(),
};

export function botReply(input: string): string {
  const q = input.toLowerCase();
  if (q.includes('requisition') || q.includes('invoice')) {
    return 'For requisitions, open Transactions → the list matching your entity, then use Edit or Acknowledge as shown on the row. If delivery failed, reduce quantities using available stock shown in the edit modal.';
  }
  if (q.includes('stock') || q.includes('return')) {
    return 'Stock returns are under Transactions. Choose BR–SC or SC–HQ based on your role. Use Stock Summary under Reports to review balances.';
  }
  if (q.includes('payment') || q.includes('ledger') || q.includes('publication')) {
    return 'Payment entries are in Payment Ledger or Publication Payments. Payment Summary under Reports shows consolidated totals.';
  }
  if (q.includes('password') || q.includes('login')) {
    return 'Use Account → Change Password to update your password. If you are locked out, contact HQ with your registered email.';
  }
  if (q.includes('dispute') || q.includes('complaint') || q.includes('ticket')) {
    return 'For formal issues, go to Support in the sidebar and submit the dispute form. You can also use this chat for quick help.';
  }
  return 'Thanks for your message. For urgent issues, open Support from the menu and submit a dispute. You can also ask about requisitions, stock, or payments here.';
}

let msgCounter = 0;

export function nextChatMessageId(): string {
  msgCounter += 1;
  return `msg-${msgCounter}-${Date.now()}`;
}
