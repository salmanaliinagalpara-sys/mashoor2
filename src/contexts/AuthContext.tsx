import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db, handleFirestoreError } from "../firebase";
import { onAuthStateChanged, User, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseEmail, getFirebasePassword } from "../lib/utils";

type Role = "admin" | "staff" | null;

interface AuthContextType {
  user: User | null;
  role: Role;
  loading: boolean;
  loginText: (username: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        try {
          const userDoc = await getDoc(doc(db, "users", u.uid));
          if (userDoc.exists()) {
            setRole(userDoc.data().role);
          } else {
            // Unlikely to happen normally unless bootstrap
            if (u.email === "salamali@mashoor-handloom.local") {
               setRole("admin");
            } else {
               setRole(null);
            }
          }
        } catch (e) {
          handleFirestoreError(e, "get", `users/${u.uid}`);
        }
      } else {
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const loginText = async (username: string, pass: string) => {
    const email = getFirebaseEmail(username);
    const password = getFirebasePassword(pass);
    
    // Attempt login
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e: any) {
      // If sign in fails, try to bootstrap if it's the admin credentials
      if (username.toLowerCase() === "salamali" && pass === "0000") {
        try {
          const userCred = await createUserWithEmailAndPassword(auth, email, password);
          await setDoc(doc(db, "users", userCred.user.uid), {
            username: "salamali",
            role: "admin",
            createdAt: Date.now()
          });
          // Successfully bootstrapped!
          return;
        } catch (createErr: any) {
          console.error("Bootstrap error", createErr);
          if (createErr.code === 'auth/email-already-in-use') {
            throw new Error("Invalid password");
          }
          throw new Error("Account creation failed: " + createErr.message);
        }
      }
      
      console.error("Login failure: ", e);
      throw new Error("Invalid username or password. Please try again.");
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, role, loading, loginText, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
