import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardHeader, CardTitle, CardContent, Input, Button, Label } from "../components/ui/ui";
import { Store, Loader2 } from "lucide-react";

export default function Login() {
  const { user, loginText, loading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmit, setIsSubmit] = useState(false);

  if (loading) {
     return <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center"><Loader2 className="animate-spin text-[#3D2B1F] w-8 h-8" /></div>
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmit(true);
    try {
      await loginText(username, password);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmit(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center flex-col items-center">
          <div className="w-16 h-16 rounded bg-orange-200 flex items-center justify-center mb-4">
            <span className="text-orange-900 font-bold text-3xl">M</span>
          </div>
          <h2 className="text-center text-3xl font-bold text-[#3D2B1F]">
            Mashoor Handloom
          </h2>
          <p className="mt-2 text-center text-sm text-[#8C6A5D]">
            System Management Login
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card>
          <CardContent className="pt-8 px-8 pb-8">
            <form className="space-y-6" onSubmit={handleSubmit}>
              {error && (
                <div className="p-3 bg-red-50 text-red-500 rounded-md text-sm border border-red-200">
                  {error}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <div className="mt-1">
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#4a3b32] focus:border-[#4a3b32] sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="mt-1">
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#4a3b32] focus:border-[#4a3b32] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <Button 
                  type="submit" 
                  disabled={isSubmit || !username || !password}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#4a3b32]"
                >
                  {isSubmit ? <Loader2 className="animate-spin mr-2" size={20} /> : null}
                  Sign in
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
