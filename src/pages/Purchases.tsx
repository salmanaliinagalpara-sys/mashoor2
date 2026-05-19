import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, Input, Button, Label } from "../components/ui/ui";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

export default function Purchases() {
  const { role } = useAuth();

  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const [purchases, setPurchases] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPurchase, setCurrentPurchase] = useState<any>(null);

  const [formData, setFormData] = useState({
    productName: "",
    quantity: 1,
    purchasePrice: 0,
    totalAmount: 0,
    vendorName: ""
  });

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "purchases")), (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setPurchases(data.sort((a,b) => b.purchaseDate - a.purchaseDate));
    }, (error) => handleFirestoreError(error, "get", "purchases"));
    return unsub;
  }, []);

  const openForm = (purchase?: any) => {
    if (purchase) {
      setCurrentPurchase(purchase);
      setFormData({
        productName: purchase.productName,
        quantity: purchase.quantity,
        purchasePrice: purchase.purchasePrice,
        totalAmount: purchase.totalAmount,
        vendorName: purchase.vendorName || ""
      });
    } else {
      setCurrentPurchase(null);
      setFormData({ productName: "", quantity: 1, purchasePrice: 0, totalAmount: 0, vendorName: "" });
    }
    setIsModalOpen(true);
  };

  const handlePriceChange = (field: string, val: number) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      updated.totalAmount = updated.quantity * updated.purchasePrice;
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentPurchase) {
        await updateDoc(doc(db, "purchases", currentPurchase.id), {
          ...formData
        });
      } else {
        await addDoc(collection(db, "purchases"), {
          ...formData,
          purchaseDate: Date.now()
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      handleFirestoreError(e, currentPurchase ? "update" : "create", "purchases");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this purchase?")) return;
    try {
      await deleteDoc(doc(db, "purchases", id));
    } catch (e) {
      handleFirestoreError(e, "delete", `purchases/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Purchases</h2>
        <Button onClick={() => openForm()} className="flex items-center gap-2">
          <Plus size={16} /> Add Purchase
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F1EC] sticky top-0">
                <tr className="text-xs uppercase text-stone-400 font-bold">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Item Name</th>
                  <th className="px-6 py-3">Vendor</th>
                  <th className="px-6 py-3 text-right">Qty</th>
                  <th className="px-6 py-3 text-right">Price</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-[#EBE4DB]">
                {purchases.map((pur) => (
                  <tr key={pur.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                    <td className="px-6 py-4">{format(pur.purchaseDate, "MMM dd, yyyy")}</td>
                    <td className="px-6 py-4 font-medium text-stone-800">{pur.productName}</td>
                    <td className="px-6 py-4">{pur.vendorName}</td>
                    <td className="px-6 py-4 text-right">{pur.quantity}</td>
                    <td className="px-6 py-4 text-right">₹{pur.purchasePrice}</td>
                    <td className="px-6 py-4 text-right font-medium text-red-600">₹{pur.totalAmount}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Button variant="ghost" className="px-2" onClick={() => openForm(pur)}>
                        <Edit size={16} className="text-blue-600" />
                      </Button>
                      <Button variant="ghost" className="px-2" onClick={() => handleDelete(pur.id)}>
                        <Trash2 size={16} className="text-red-500" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {purchases.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">No purchases found.</td>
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
              <CardTitle>{currentPurchase ? "Edit Purchase" : "Add Purchase"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2">
                  <Label>Item Name</Label>
                  <Input required value={formData.productName} onChange={e => setFormData({...formData, productName: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Vendor Name</Label>
                  <Input value={formData.vendorName} onChange={e => setFormData({...formData, vendorName: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Quantity</Label>
                    <Input required type="number" min="1" value={formData.quantity} onChange={e => handlePriceChange('quantity', Number(e.target.value))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Unit Price (₹)</Label>
                    <Input required type="number" min="0" value={formData.purchasePrice} onChange={e => handlePriceChange('purchasePrice', Number(e.target.value))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Total Amount (₹)</Label>
                  <Input readOnly className="bg-gray-50" value={formData.totalAmount} />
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
