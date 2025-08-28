import { useState } from "react";
import { useUser } from "@/contexts/UserContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, EyeOff, User, Building } from "lucide-react";
import { BRUNEI_DISTRICTS, MUKIMS_BY_DISTRICT } from "@/types/biofield";

export function RegisterForm() {
  const { register } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    password: "",
    confirmPassword: "",
    email: "",
    phone: "",
    role: "customer",
    district: "",
    mukim: "",
    address: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      setIsLoading(false);
      return;
    }

    // Validate location selection for all users
    if (!formData.district) {
      setError("Please select a district");
      setIsLoading(false);
      return;
    }
    if (!formData.mukim) {
      setError("Please select a mukim");
      setIsLoading(false);
      return;
    }
    
    // Validate address for customers
    if (formData.role === 'customer' && !formData.address) {
      setError("Please enter your address");
      setIsLoading(false);
      return;
    }

    try {
      const success = await register({
        ...formData,
        username: `${formData.firstName.toLowerCase()}_${formData.lastName.toLowerCase()}`,
        fullName: `${formData.firstName} ${formData.lastName}`,
      });
      if (success) {
        setShowSuccess(true);
        setTimeout(() => {
          window.location.hash = "/login";
        }, 2000);
      } else {
        setError("Registration failed");
      }
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value,
      // Reset mukim when district changes
      ...(name === 'district' ? { mukim: '' } : {})
    }));
  };

  const handleRoleSelect = (role: string) => {
    setFormData(prev => ({
      ...prev,
      role
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Account</CardTitle>
        <CardDescription>
          Join Kitar360 to start managing your waste efficiently
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Selection - Two Boxes at Top */}
          <div className="space-y-2">
            <Label>Select Your Role</Label>
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  formData.role === 'customer'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => handleRoleSelect('customer')}
              >
                <div className="flex flex-col items-center text-center">
                  <User className={`w-8 h-8 mb-2 ${
                    formData.role === 'customer' ? 'text-green-600' : 'text-gray-400'
                  }`} />
                  <span className={`font-medium ${
                    formData.role === 'customer' ? 'text-green-700' : 'text-gray-700'
                  }`}>
                    Customer
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    Request waste pickups
                  </span>
                </div>
              </div>
              
              <div
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  formData.role === 'operator'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => handleRoleSelect('operator')}
              >
                <div className="flex flex-col items-center text-center">
                  <Building className={`w-8 h-8 mb-2 ${
                    formData.role === 'operator' ? 'text-green-600' : 'text-gray-400'
                  }`} />
                  <span className={`font-medium ${
                    formData.role === 'operator' ? 'text-green-700' : 'text-gray-700'
                  }`}>
                    Operator
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    Collect waste
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                name="firstName"
                type="text"
                value={formData.firstName}
                onChange={handleChange}
                required
                disabled={isLoading}
                placeholder="Enter first name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input
                id="lastName"
                name="lastName"
                type="text"
                value={formData.lastName}
                onChange={handleChange}
                required
                disabled={isLoading}
                placeholder="Enter last name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={isLoading}
              placeholder="Enter your email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              required
              disabled={isLoading}
              placeholder="Enter phone number"
            />
          </div>

          {/* Location selection for all users */}
          <div className="space-y-2">
            <Label htmlFor="district">{formData.role === 'operator' ? 'Service District *' : 'District *'}</Label>
            <Select
              value={formData.district}
              onValueChange={(value) => handleSelectChange('district', value)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={formData.role === 'operator' ? 'Select your service district' : 'Select your district'} />
              </SelectTrigger>
              <SelectContent>
                {BRUNEI_DISTRICTS.map((district) => (
                  <SelectItem key={district} value={district}>
                    {district}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {formData.district && (
            <div className="space-y-2">
              <Label htmlFor="mukim">{formData.role === 'operator' ? 'Service Mukim *' : 'Mukim *'}</Label>
              <Select
                value={formData.mukim}
                onValueChange={(value) => handleSelectChange('mukim', value)}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formData.role === 'operator' ? 'Select your service mukim' : 'Select your mukim'} />
                </SelectTrigger>
                <SelectContent>
                  {(MUKIMS_BY_DISTRICT[formData.district as keyof typeof MUKIMS_BY_DISTRICT] || []).map((mukim) => (
                    <SelectItem key={mukim} value={mukim}>
                      {mukim}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Address field for customers */}
          {formData.role === 'customer' && formData.mukim && (
            <div className="space-y-2">
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                name="address"
                type="text"
                value={formData.address}
                onChange={handleChange}
                required
                disabled={isLoading}
                placeholder="Enter your full address"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">Password *</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={handleChange}
                required
                disabled={isLoading}
                placeholder="Enter password"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password *</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                disabled={isLoading}
                placeholder="Confirm your password"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isLoading}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          {showSuccess && (
            <div className="p-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-md">
              Account created successfully! Redirecting to login...
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
} 