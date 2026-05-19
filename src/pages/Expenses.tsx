import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, Input, Button, Label } from "../components/ui/ui";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

export default function Expenses() {
  const { role } = useAuth();
  
  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const [expenses, setExpenses] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentExpense, setCurrentExpense] = useState<any>(null);

  const [formData, setFormData] = useState({
    expenseName: "",
    amount: 0,
    description: ""
  });

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "expenses")), (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setExpenses(data.sort((a,b) => b.expenseDate - a.expenseDate));
    }, (error) => handleFirestoreError(error, "get", "expenses"));
    return unsub;
  }, []);

  const openForm = (expense?: any) => {
    if (expense) {
      setCurrentExpense(expense);
      setFormData({
        expenseName: expense.expenseName,
        amount: expense.amount,
        description: expense.description || ""
      });
    } else {
      setCurrentExpense(null);
      setFormData({ expenseName: "", amount: 0, description: "" });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentExpense) {
        await updateDoc(doc(db, "expenses", currentExpense.id), {
          ...formData
        });
      } else {
        await addDoc(collection(db, "expenses"), {
          ...formData,
          expenseDate: Date.now()
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      handleFirestoreError(e, currentExpense ? "update" : "create", "expenses");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) return;
    try {
      await deleteDoc(doc(db, "expenses", id));
    } catch (e) {
      handleFirestoreError(e, "delete", `expenses/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Expenses</h2>
        <Button onClick={() => openForm()} className="flex items-center gap-2">
          <Plus size={16} /> Add Expense
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F1EC] sticky top-0">
                <tr className="text-xs uppercase text-stone-400 font-bold">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Expense Name</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-[#EBE4DB]">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                    <td className="px-6 py-4">{format(exp.expenseDate, "MMM dd, yyyy")}</td>
                    <td className="px-6 py-4 font-medium text-stone-800">{exp.expenseName}</td>
                    <td className="px-6 py-4 text-gray-500">{exp.description}</td>
                    <td className="px-6 py-4 text-right font-medium text-red-600">₹{exp.amount}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Button variant="ghost" className="px-2" onClick={() => openForm(exp)}>
                        <Edit size={16} className="text-blue-600" />
                      </Button>
                      <Button variant="ghost" className="px-2" onClick={() => handleDelete(exp.id)}>
                        <Trash2 size={16} className="text-red-500" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No expenses found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>{currentExpense ? "Edit Expense" : "Add New Expense"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2">
                  <Label>Expense Name</Label>
                  <Input required value={formData.expenseName} onChange={e => setFormData({...formData, expenseName: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Amount (₹)</Label>
                  <Input required type="number" min="0" value={formData.amount} onChange={e => setFormData({...formData, amount: Number(e.target.value)})} />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit">Save</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
