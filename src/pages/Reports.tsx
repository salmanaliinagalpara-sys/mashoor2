import React, { useEffect, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, Select } from "../components/ui/ui";
import { collection, onSnapshot, query } from "firebase/firestore";
import { db, handleFirestoreError } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { startOfDay, startOfMonth, startOfYear, endOfDay, endOfMonth, endOfYear, format } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

export default function Reports() {
  const { role } = useAuth();
  
  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const [dateFilter, setDateFilter] = useState("month");
  
  const [orders, setOrders] = useState<any[]>([]);
  const [readySales, setReadySales] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);

  useEffect(() => {
    const unsubO = onSnapshot(collection(db, "orders"), snap => setOrders(snap.docs.map(d => d.data())));
    const unsubR = onSnapshot(collection(db, "readySales"), snap => setReadySales(snap.docs.map(d => d.data())));
    const unsubP = onSnapshot(collection(db, "purchases"), snap => setPurchases(snap.docs.map(d => d.data())));
    const unsubE = onSnapshot(collection(db, "expenses"), snap => setExpenses(snap.docs.map(d => d.data())));
    
    return () => { unsubO(); unsubR(); unsubP(); unsubE(); };
  }, []);

  const metrics = useMemo(() => {
    const now = new Date();
    let start = 0, end = 0;

    if (dateFilter === "today") {
      start = startOfDay(now).getTime(); end = endOfDay(now).getTime();
    } else if (dateFilter === "month") {
      start = startOfMonth(now).getTime(); end = endOfMonth(now).getTime();
    } else if (dateFilter === "year") {
      start = startOfYear(now).getTime(); end = endOfYear(now).getTime();
    }

    const filteredOrders = orders.filter(o => o.orderDate >= start && o.orderDate <= end);
    const filteredReadySales = readySales.filter(o => o.saleDate >= start && o.saleDate <= end);
    const filteredPurchases = purchases.filter(o => o.purchaseDate >= start && o.purchaseDate <= end);
    const filteredExpenses = expenses.filter(o => o.expenseDate >= start && o.expenseDate <= end);

    const orderSales = filteredOrders.reduce((sum, o) => sum + o.price, 0);
    const readyS = filteredReadySales.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalSales = orderSales + readyS;
    
    const totalPurchases = filteredPurchases.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalExpenses = filteredExpenses.reduce((sum, o) => sum + o.amount, 0);

    const profit = totalSales - totalPurchases - totalExpenses;

    const chartData = [
      { name: "Orders Sales", amount: orderSales },
      { name: "Ready Sales", amount: readyS },
      { name: "Purchases", amount: totalPurchases },
      { name: "Expenses", amount: totalExpenses }
    ];

    return { totalSales, totalPurchases, totalExpenses, profit, chartData };
  }, [orders, readySales, purchases, expenses, dateFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#3D2B1F]">Business Reports</h2>
        <div className="flex flex-col sm:flex-row gap-2 items-center">
            <span className="text-sm font-medium text-gray-500">Timeframe:</span>
            <Select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="w-[180px]">
              <option value="today">Today</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">₹{metrics.totalSales}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Purchases</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">₹{metrics.totalPurchases}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">₹{metrics.totalExpenses}</div>
          </CardContent>
        </Card>
        <Card className="bg-[#3D2B1F] text-white border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-stone-300">Net Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">₹{metrics.profit}</div>
            <p className="text-xs text-stone-400 mt-1">Sales - Purchases - Expenses</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Financial Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Bar dataKey="amount" fill="#4a3b32" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
