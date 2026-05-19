import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, Input, Button, Label } from "../components/ui/ui";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

export default function ReadySales() {
  const { role } = useAuth();
  const [sales, setSales] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSale, setCurrentSale] = useState<any>(null);

  const [formData, setFormData] = useState({
    productName: "",
    quantity: 1,
    salePrice: 0,
    totalAmount: 0
  });

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "readySales")), (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setSales(data.sort((a,b) => b.saleDate - a.saleDate));
    }, (error) => handleFirestoreError(error, "get", "readySales"));
    return unsub;
  }, []);

  const openForm = (sale?: any) => {
    if (sale) {
      setCurrentSale(sale);
      setFormData({
        productName: sale.productName,
        quantity: sale.quantity,
        salePrice: sale.salePrice,
        totalAmount: sale.totalAmount
      });
    } else {
      setCurrentSale(null);
      setFormData({ productName: "", quantity: 1, salePrice: 0, totalAmount: 0 });
    }
    setIsModalOpen(true);
  };

  const handlePriceChange = (field: string, val: number) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      updated.totalAmount = updated.quantity * updated.salePrice;
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentSale) {
        await updateDoc(doc(db, "readySales", currentSale.id), {
          ...formData
        });
      } else {
        await addDoc(collection(db, "readySales"), {
          ...formData,
          saleDate: Date.now()
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      handleFirestoreError(e, currentSale ? "update" : "create", "readySales");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this sale?")) return;
    try {
      await deleteDoc(doc(db, "readySales", id));
    } catch (e) {
      handleFirestoreError(e, "delete", `readySales/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Ready Sales</h2>
        <Button onClick={() => openForm()} className="flex items-center gap-2" variant="default">
          <Plus size={16} /> Quick Sale
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F1EC] sticky top-0">
                <tr className="text-xs uppercase text-stone-400 font-bold">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Product Name</th>
                  <th className="px-6 py-3 text-right">Qty</th>
                  <th className="px-6 py-3 text-right">Price</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-[#EBE4DB]">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                    <td className="px-6 py-4">{format(sale.saleDate, "MMM dd, yyyy p")}</td>
                    <td className="px-6 py-4 font-medium text-stone-800">{sale.productName}</td>
                    <td className="px-6 py-4 text-right">{sale.quantity}</td>
                    <td className="px-6 py-4 text-right">₹{sale.salePrice}</td>
                    <td className="px-6 py-4 text-right font-medium">₹{sale.totalAmount}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                       {role === "admin" && (
                        <>
                          <Button variant="ghost" className="px-2" onClick={() => openForm(sale)}>
                            <Edit size={16} className="text-blue-600" />
                          </Button>
                          <Button variant="ghost" className="px-2" onClick={() => handleDelete(sale.id)}>
                            <Trash2 size={16} className="text-red-500" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-gray-500">No ready sales recorded.</td>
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
              <CardTitle>{currentSale ? "Edit Sale" : "New Ready Sale"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2">
                  <Label>Product Name</Label>
                  <Input required value={formData.productName} onChange={e => setFormData({...formData, productName: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Quantity</Label>
                    <Input required type="number" min="1" value={formData.quantity} onChange={e => handlePriceChange('quantity', Number(e.target.value))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Unit Price (₹)</Label>
                    <Input required type="number" min="0" value={formData.salePrice} onChange={e => handlePriceChange('salePrice', Number(e.target.value))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Total Amount (₹)</Label>
                  <Input readOnly className="bg-gray-50" value={formData.totalAmount} />
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit">Save Sale</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
