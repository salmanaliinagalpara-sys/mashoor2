import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, Input, Button, Label } from "../components/ui/ui";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { Search, Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

export default function Customers() {
  const { role } = useAuth();
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState<any>(null);

  const [formData, setFormData] = useState({
    customerName: "",
    mobileNumber: "",
    address: ""
  });

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "customers")), (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setCustomers(data.sort((a,b) => b.createdAt - a.createdAt));
    }, (error) => handleFirestoreError(error, "get", "customers"));
    return unsub;
  }, []);

  const openForm = (customer?: any) => {
    if (customer) {
      setCurrentCustomer(customer);
      setFormData({
        customerName: customer.customerName,
        mobileNumber: customer.mobileNumber,
        address: customer.address
      });
    } else {
      setCurrentCustomer(null);
      setFormData({ customerName: "", mobileNumber: "", address: "" });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentCustomer) {
        await updateDoc(doc(db, "customers", currentCustomer.id), {
          ...formData
        });
      } else {
        await addDoc(collection(db, "customers"), {
          ...formData,
          createdAt: Date.now()
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      handleFirestoreError(e, currentCustomer ? "update" : "create", "customers");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) return;
    try {
      await deleteDoc(doc(db, "customers", id));
    } catch (e) {
      handleFirestoreError(e, "delete", `customers/${id}`);
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.mobileNumber.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Customers</h2>
        <Button onClick={() => openForm()} className="flex items-center gap-2">
          <Plus size={16} /> Add Customer
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search by name or mobile..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F1EC] sticky top-0">
                <tr className="text-xs uppercase text-stone-400 font-bold">
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Mobile No.</th>
                  <th className="px-6 py-3">Address</th>
                  <th className="px-6 py-3">Created</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-[#EBE4DB]">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-stone-800">{customer.customerName}</td>
                    <td className="px-6 py-4">{customer.mobileNumber}</td>
                    <td className="px-6 py-4">{customer.address}</td>
                    <td className="px-6 py-4">{format(customer.createdAt, "MMM dd, yyyy")}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Button variant="ghost" className="px-2" onClick={() => openForm(customer)}>
                        <Edit size={16} className="text-blue-600" />
                      </Button>
                      {role === "admin" && (
                        <Button variant="ghost" className="px-2" onClick={() => handleDelete(customer.id)}>
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No customers found</td>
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
              <CardTitle>{currentCustomer ? "Edit Customer" : "Add New Customer"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2">
                  <Label>Customer Name</Label>
                  <Input required value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Mobile Number</Label>
                  <Input required value={formData.mobileNumber} onChange={e => setFormData({...formData, mobileNumber: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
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
