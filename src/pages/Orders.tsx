import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, Input, Button, Label, Select } from "../components/ui/ui";
import { collection, onSnapshot, query, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { Search, Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../contexts/AuthContext";

export default function Orders() {
  const { role } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<any>(null);

  const [formData, setFormData] = useState({
    customerName: "",
    mobileNumber: "",
    productType: "Green Net",
    length: 0,
    width: 0,
    color: "",
    quantity: 1,
    price: 0,
    advancePayment: 0,
    remainingBalance: 0,
    orderStatus: "Pending",
    notes: ""
  });

  const productTypes = ["Green Net", "Plastic Parda", "AC Cover", "Bike Cover", "Bedsheet", "Curtain", "Gadla Cover", "Sofa Cover", "Other"];

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "orders")), (snapshot) => {
      const data: any[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() });
      });
      setOrders(data.sort((a,b) => b.orderDate - a.orderDate));
    }, (error) => handleFirestoreError(error, "get", "orders"));
    return unsub;
  }, []);

  const openForm = (order?: any) => {
    if (order) {
      setCurrentOrder(order);
      setFormData({
        ...order
      });
    } else {
      setCurrentOrder(null);
      setFormData({
        customerName: "",
        mobileNumber: "",
        productType: "Green Net",
        length: 0,
        width: 0,
        color: "",
        quantity: 1,
        price: 0,
        advancePayment: 0,
        remainingBalance: 0,
        orderStatus: "Pending",
        notes: ""
      });
    }
    setIsModalOpen(true);
  };

  const handlePriceChange = (field: string, val: number) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: val };
      updated.remainingBalance = Math.max(0, updated.price - updated.advancePayment);
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentOrder) {
        await updateDoc(doc(db, "orders", currentOrder.id), {
          ...formData
        });
      } else {
        await addDoc(collection(db, "orders"), {
          ...formData,
          orderDate: Date.now(),
          deliveryDate: 0
        });
      }
      setIsModalOpen(false);
    } catch (e) {
      handleFirestoreError(e, currentOrder ? "update" : "create", "orders");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this order?")) return;
    try {
      await deleteDoc(doc(db, "orders", id));
    } catch (e) {
      handleFirestoreError(e, "delete", `orders/${id}`);
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          o.mobileNumber.includes(searchQuery) || 
                          o.id.includes(searchQuery);
    const matchesStatus = statusFilter === "All" || o.orderStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Orders</h2>
        <Button onClick={() => openForm()} className="flex items-center gap-2">
          <Plus size={16} /> New Order
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative flex-1 w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search by customer, mobile, or ID..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Ready">Ready</option>
              <option value="Delivered">Delivered</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F1EC] sticky top-0">
                <tr className="text-xs uppercase text-stone-400 font-bold">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Product</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3 text-right">Balance</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-[#EBE4DB]">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                    <td className="px-6 py-4">{format(order.orderDate, "MMM dd, yyyy")}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-stone-800">{order.customerName}</div>
                      <div className="text-xs text-gray-500">{order.mobileNumber}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div>{order.productType}</div>
                      {(order.length > 0 && order.width > 0) && (
                        <div className="text-xs text-gray-500">{order.length}x{order.width} | {order.color}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right font-medium">₹{order.price}</td>
                    <td className="px-6 py-4 text-right">
                      {order.remainingBalance > 0 ? (
                         <span className="text-red-600 font-medium">₹{order.remainingBalance}</span>
                      ) : (
                         <span className="text-green-600">Paid</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold
                          ${order.orderStatus === 'Pending' ? 'bg-orange-100 text-orange-800' : ''}
                          ${order.orderStatus === 'Ready' ? 'bg-blue-100 text-blue-800' : ''}
                          ${order.orderStatus === 'Delivered' ? 'bg-green-100 text-green-800' : ''}
                      `}>
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Button variant="ghost" className="px-2" onClick={() => openForm(order)}>
                        <Edit size={16} className="text-blue-600" />
                      </Button>
                      {role === "admin" && (
                        <Button variant="ghost" className="px-2" onClick={() => handleDelete(order.id)}>
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">No orders found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <Card className="w-full max-w-2xl my-8">
            <CardHeader>
              <CardTitle>{currentOrder ? "Edit Order" : "Add New Order"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Customer Name</Label>
                    <Input required value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Mobile Number</Label>
                    <Input required value={formData.mobileNumber} onChange={e => setFormData({...formData, mobileNumber: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Product Type</Label>
                    <Select value={formData.productType} onChange={e => setFormData({...formData, productType: e.target.value})}>
                      {productTypes.map(pt => <option key={pt} value={pt}>{pt}</option>)}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <Input value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Length (inches/cm)</Label>
                    <Input type="number" min="0" value={formData.length} onChange={e => setFormData({...formData, length: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Width (inches/cm)</Label>
                    <Input type="number" min="0" value={formData.width} onChange={e => setFormData({...formData, width: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Quantity</Label>
                    <Input required type="number" min="1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <Label>Total Price (₹)</Label>
                    <Input required type="number" min="0" value={formData.price} onChange={e => handlePriceChange('price', Number(e.target.value))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Advance Payment (₹)</Label>
                    <Input required type="number" min="0" value={formData.advancePayment} onChange={e => handlePriceChange('advancePayment', Number(e.target.value))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Remaining Balance (₹)</Label>
                    <Input readOnly className="bg-gray-50" value={formData.remainingBalance} />
                  </div>
                  <div className="space-y-2">
                    <Label>Order Status</Label>
                    <Select value={formData.orderStatus} onChange={e => setFormData({...formData, orderStatus: e.target.value})}>
                      <option value="Pending">Pending</option>
                      <option value="Ready">Ready</option>
                      <option value="Delivered">Delivered</option>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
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
