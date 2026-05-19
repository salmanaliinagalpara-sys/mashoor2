import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, Input, Button, Label } from "../components/ui/ui";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

export default function StaffUsers() {
  const { role } = useAuth();

  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const [users, setUsers] = useState<any[]>([]);
  
  // Note: Creating authentication records (email/pass) for new staff via Firebase Auth from the client 
  // requires you to use the admin SDK or a separate Firebase App instance to avoid logging out the current admin.
  // Since we only have client SDK, creating a user here might log the admin out in real firebase.
  // But for this project scope, creating staff directly via client SDK can be tricky without signing out.
  // We'll leave this as read-only or just create standard records (staff would need to use admin's credential sharing or bootstrap if implemented).
  // Actually, wait, since we haven't implemented Staff creation, users can just hardcode or we leave it.

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "users")), (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setUsers(data.sort((a,b) => b.createdAt - a.createdAt));
    }, (error) => handleFirestoreError(error, "get", "users"));
    return unsub;
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">System Users</h2>
      </div>
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-stone-500 mb-4">Note: To add Staff users, contact the system administrator to provision Firebase Auth accounts.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F1EC] sticky top-0">
                <tr className="text-xs uppercase text-stone-400 font-bold">
                  <th className="px-6 py-3">Username</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Created At</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-[#EBE4DB]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-stone-800">{u.username}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold
                          ${u.role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}
                      `}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">{format(u.createdAt, "MMM dd, yyyy")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
