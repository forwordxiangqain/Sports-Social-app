import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  writeBatch,
  query,
  orderBy
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Match, Registration, User } from '../types';
import { INITIAL_MATCHES, MOCK_USERS } from '../data/seedData';

// Firestore Error Types and Handling
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Collection references
const matchesCol = collection(db, 'matches');
const regsCol = collection(db, 'registrations');
const usersCol = collection(db, 'users');

// Subscribe to users in real-time
export function subscribeToUsers(onUpdate: (users: User[]) => void) {
  return onSnapshot(usersCol, (snapshot) => {
    const users: User[] = [];
    snapshot.forEach((doc) => {
      users.push({ id: doc.id, ...doc.data() } as User);
    });
    onUpdate(users);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'users');
  });
}

// Subscribe to matches in real-time
export function subscribeToMatches(onUpdate: (matches: Match[]) => void) {
  const q = query(matchesCol, orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const matches: Match[] = [];
    snapshot.forEach((doc) => {
      matches.push({ id: doc.id, ...doc.data() } as Match);
    });
    onUpdate(matches);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'matches');
  });
}

// Subscribe to registrations in real-time
export function subscribeToRegistrations(onUpdate: (registrations: Registration[]) => void) {
  return onSnapshot(regsCol, (snapshot) => {
    const registrations: Registration[] = [];
    snapshot.forEach((doc) => {
      registrations.push({ id: doc.id, ...doc.data() } as Registration);
    });
    onUpdate(registrations);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'registrations');
  });
}

// Register or save user
export async function registerUserInFirestore(user: User) {
  try {
    await setDoc(doc(db, 'users', user.id), user);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.id}`);
  }
}

// Add a new match
export async function addMatchInFirestore(match: Match) {
  try {
    await setDoc(doc(db, 'matches', match.id), match);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${match.id}`);
  }
}

// Update an existing match
export async function updateMatchInFirestore(matchId: string, updatedFields: Partial<Match>) {
  try {
    await updateDoc(doc(db, 'matches', matchId), updatedFields);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}`);
  }
}

// Add a registration
export async function addRegistrationInFirestore(reg: Registration) {
  try {
    await setDoc(doc(db, 'registrations', reg.id), reg);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registrations/${reg.id}`);
  }
}

// Update a registration status
export async function updateRegistrationInFirestore(regId: string, status: 'active' | 'cancelled') {
  try {
    await updateDoc(doc(db, 'registrations', regId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registrations/${regId}`);
  }
}

// Delete or cancel registrations for a cancelled match
export async function cancelMatchRegistrationsInFirestore(matchId: string, regs: Registration[]) {
  const batch = writeBatch(db);
  const matchRegs = regs.filter(r => r.matchId === matchId && r.status === 'active');
  for (const r of matchRegs) {
    const ref = doc(db, 'registrations', r.id);
    batch.update(ref, { status: 'cancelled' });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'registrations (batch update)');
  }
}

// Seed the database if it is empty
export async function seedDatabaseIfEmpty() {
  let usersSnap;
  let matchesSnap;
  
  try {
    usersSnap = await getDocs(usersCol);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'users');
    return;
  }

  try {
    matchesSnap = await getDocs(matchesCol);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'matches');
    return;
  }

  // 1. Seed users if empty
  if (usersSnap.empty) {
    console.log("Firestore users collection is empty. Seeding initial users...");
    const batch = writeBatch(db);
    for (const u of MOCK_USERS) {
      batch.set(doc(db, 'users', u.id), u);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users (seed batch)');
    }
  }

  // 2. Seed matches and registrations if empty
  if (matchesSnap.empty) {
    console.log("Firestore matches collection is empty. Seeding initial data...");
    const batch = writeBatch(db);

    // Initial matches seed
    for (const match of INITIAL_MATCHES) {
      const matchRef = doc(db, 'matches', match.id);
      batch.set(matchRef, match);
    }

    // Initial registrations seed
    const initialRegs: Registration[] = [];

    for (const reg of initialRegs) {
      const regRef = doc(db, 'registrations', reg.id);
      batch.set(regRef, reg);
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'matches/registrations (seed batch)');
    }
    console.log("Firestore successfully seeded!");
  } else {
    console.log("Firestore is already populated, skipping seed.");
  }

  // Clean up legacy mock matches and registrations if they exist in database
  try {
    const matchesQuerySnap = await getDocs(matchesCol);
    const regsQuerySnap = await getDocs(regsCol);
    const cleanupBatch = writeBatch(db);
    
    matchesQuerySnap.forEach((doc) => {
      const data = doc.data();
      if (doc.id.startsWith('match_') || (data.organizerId && data.organizerId.startsWith('user_'))) {
        cleanupBatch.delete(doc.ref);
      }
    });

    regsQuerySnap.forEach((doc) => {
      const data = doc.data();
      if (doc.id.startsWith('reg_') || (data.userId && data.userId.startsWith('user_')) || (data.matchId && data.matchId.startsWith('match_'))) {
        cleanupBatch.delete(doc.ref);
      }
    });
    
    await cleanupBatch.commit();
    console.log("Successfully cleaned up all legacy mock matches and registrations from Firestore.");
  } catch (err) {
    console.warn("Legacy mock cleanup warning:", err);
  }
}

// Reset the database back to standard seeds
export async function resetDatabaseToSeeds() {
  const batch = writeBatch(db);

  // 1. Delete all existing users
  let usersSnap;
  try {
    usersSnap = await getDocs(usersCol);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'users');
    return;
  }
  usersSnap.forEach((doc) => {
    batch.delete(doc.ref);
  });

  // 2. Delete all existing matches
  let matchesSnap;
  try {
    matchesSnap = await getDocs(matchesCol);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'matches');
    return;
  }
  matchesSnap.forEach((doc) => {
    batch.delete(doc.ref);
  });

  // 3. Delete all existing registrations
  let regsSnap;
  try {
    regsSnap = await getDocs(regsCol);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'registrations');
    return;
  }
  regsSnap.forEach((doc) => {
    batch.delete(doc.ref);
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'collections (reset clear batch)');
  }

  // 4. Write default seeds
  const seedBatch = writeBatch(db);
  for (const u of MOCK_USERS) {
    const userRef = doc(db, 'users', u.id);
    seedBatch.set(userRef, u);
  }

  for (const match of INITIAL_MATCHES) {
    const matchRef = doc(db, 'matches', match.id);
    seedBatch.set(matchRef, match);
  }

  const initialRegs: Registration[] = [];

  for (const reg of initialRegs) {
    const regRef = doc(db, 'registrations', reg.id);
    seedBatch.set(regRef, reg);
  }

  try {
    await seedBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'collections (reset seed batch)');
  }
}
