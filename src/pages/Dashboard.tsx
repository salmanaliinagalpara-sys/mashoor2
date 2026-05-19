import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/ui";
import { IndianRupee, ShoppingBag, PackageCheck, AlertCircle, ShoppingCart } from "lucide-react";
import { collection, onSnapshot, query, where, getDocs } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { format, startOfDay, startOfMonth, endOfDay, endOfMonth } from "date-fns";

export default function Dashboard() {
  const { role } = useAuth();
  const [stats, setStats] = useState({
    todaySale: 0,
    monthlySale: 0,
    totalExpense: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
  });

  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  useEffect(() => {
    // Only Admin gets to see full financial stats based on rules
    const today = startOfDay(new Date()).getTime();
    const month = startOfMonth(new Date()).getTime();
    
    // Fetch pending orders
    const ordersUnsub = onSnapshot(query(collection(db, "orders")), (snapshot) => {
      let pending = 0;
      let delivered = 0;
      const recent: any[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.orderStatus === "Pending") pending++;
        if (data.orderStatus === "Delivered") delivered++;
        recent.push({ id: doc.id, ...data });
      });
      setRecentOrders(recent.sort((a,b) => b.orderDate - a.orderDate).slice(0, 5));
      setStats(s => ({ ...s, pendingOrders: pending, deliveredOrders: delivered }));
    }, (error) => handleFirestoreError(error, "get", "orders"));

    let salesUnsub = () => {};
    let expensesUnsub = () => {};

    if (role === "admin") {
       salesUnsub = onSnapshot(query(collection(db, "readySales")), (snapshot) => {
         let todayS = 0;
         let monthS = 0;
         snapshot.forEach(doc => {
           const data = doc.data();
           if (data.saleDate >= today) todayS += data.totalAmount;
           if (data.saleDate >= month) monthS += data.totalAmount;
         });
         setStats(s => ({ ...s, todaySale: todayS, monthlySale: monthS }));
       }, (error) => handleFirestoreError(error, "get", "readySales"));

       expensesUnsub = onSnapshot(query(collection(db, "expenses")), (snapshot) => {
         let monthE = 0;
         snapshot.forEach(doc => {
           const data = doc.data();
           if (data.expenseDate >= month) monthE += data.amount;
         });
         setStats(s => ({ ...s, totalExpense: monthE }));
       }, (error) => handleFirestoreError(error, "get", "expenses"));
    }

    return () => {
      ordersUnsub();
      salesUnsub();
      expensesUnsub();
    };
  }, [role]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Dashboard</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {role === "admin" && (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">Today's Sales</CardTitle>
                <IndianRupee className="h-4 w-4 text-[#4a3b32]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">₹{stats.todaySale}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">Monthly Sales</CardTitle>
                <IndianRupee className="h-4 w-4 text-[#4a3b32]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">₹{stats.monthlySale}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">This Month Expenses</CardTitle>
                <AlertCircle className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900">₹{stats.totalExpense}</div>
              </CardContent>
            </Card>
          </>
        )}
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Pending Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{stats.pendingOrders}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Delivered Orders</CardTitle>
            <PackageCheck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{stats.deliveredOrders}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-1 lg:col-span-7">
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F4F1EC] sticky top-0">
                  <tr className="text-xs uppercase text-stone-400 font-bold">
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-6 py-3">Product</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-[#EBE4DB]">
                  {recentOrders.map((order: any) => (
                    <tr key={order.id} className="hover:bg-[#F4F1EC]/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-stone-800">{order.customerName}</td>
                      <td className="px-6 py-4">{order.productType}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold
                          ${order.orderStatus === 'Pending' ? 'bg-orange-100 text-orange-800' : ''}
                          ${order.orderStatus === 'Ready' ? 'bg-blue-100 text-blue-800' : ''}
                          ${order.orderStatus === 'Delivered' ? 'bg-green-100 text-green-800' : ''}
                        `}>
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4">{format(order.orderDate, "MMM dd, yyyy")}</td>
                    </tr>
                  ))}
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-4 text-center text-gray-500">No recent orders</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
