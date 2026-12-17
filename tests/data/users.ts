export const USERS = {
  standard: {
    email: 'standard@finflow.demo',
    password: 'Pass123!',
    name: 'Alex Morgan',
    tier: 'STANDARD' as const,
  },
  vip: {
    email: 'vip@finflow.demo',
    password: 'VipPass123!',
    name: 'Elena Vance',
    tier: 'VIP' as const,
  },
  compliance: {
    email: 'compliance@finflow.demo',
    password: 'Admin123!',
    name: 'Marcus Chen',
    role: 'COMPLIANCE' as const,
  },
};

export const VALID_IBAN = 'DE89370400440532013000';
