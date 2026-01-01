import { useState, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { trpc } from "@/lib/trpc";
import { Upload, FileText, CheckCircle, XCircle, ArrowLeft, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function UploadCSV() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [csvContent, setCsvContent] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateMutation = trpc.hospitals.validateCSV.useMutation();
  const uploadMutation = trpc.hospitals.bulkUpload.useMutation({
    onSuccess: (data) => {
      toast.success(`Batch processed successfully! Batch ID: ${data.batch_id.slice(0, 8)}`);
      setLocation(`/batch/${data.batch_id}`);
    },
    onError: (error) => {
      toast.error(`Upload failed: ${error.message}`);
    },
  });

  if (authLoading) {
    return <DashboardLayout>Loading...</DashboardLayout>;
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a CSV file");
      return;
    }

    setFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setCsvContent(content);
      // Auto-validate
      validateMutation.mutate({ content });
    };
    reader.readAsText(file);
  };

  const handleUpload = () => {
    if (!csvContent) {
      toast.error("Please select a CSV file first");
      return;
    }

    uploadMutation.mutate({ csvContent });
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Upload CSV</h1>
            <p className="text-muted-foreground mt-1">
              Upload a CSV file with hospital records (max 20 hospitals)
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>CSV Format Requirements</CardTitle>
            <CardDescription>
              Your CSV file must include the following columns:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                <div>
                  <strong>name</strong> (required) - Hospital name
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                <div>
                  <strong>address</strong> (required) - Hospital address
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                <div>
                  <strong>phone</strong> (optional) - Hospital phone number
                </div>
              </div>
            </div>
            <div className="mt-4 p-3 bg-muted rounded-md">
              <p className="text-sm font-mono">
                name,address,phone<br />
                General Hospital,123 Main St,555-1234<br />
                City Medical Center,456 Oak Ave,555-5678
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive ? "border-primary bg-primary/5" : "border-border"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileInput}
                className="hidden"
              />
              {file ? (
                <div className="space-y-4">
                  <FileText className="w-12 h-12 mx-auto text-primary" />
                  <div>
                    <p className="font-semibold">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  <Button variant="outline" onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setCsvContent("");
                    validateMutation.reset();
                  }}>
                    Remove File
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <Upload className="w-12 h-12 mx-auto text-muted-foreground" />
                  <div>
                    <p className="font-semibold">Drop your CSV file here</p>
                    <p className="text-sm text-muted-foreground">or click to browse</p>
                  </div>
                </div>
              )}
            </div>

            {validateMutation.isPending && (
              <Alert className="mt-4">
                <Loader2 className="w-4 h-4 animate-spin" />
                <AlertDescription>Validating CSV format...</AlertDescription>
              </Alert>
            )}

            {validateMutation.data && !validateMutation.data.valid && (
              <Alert variant="destructive" className="mt-4">
                <XCircle className="w-4 h-4" />
                <AlertDescription>
                  <strong>Validation errors:</strong>
                  <ul className="list-disc list-inside mt-2">
                    {validateMutation.data.errors?.map((error, i) => (
                      <li key={i}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {validateMutation.data && validateMutation.data.valid && (
              <Alert className="mt-4 border-green-500 bg-green-50 text-green-900">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <AlertDescription>
                  CSV format is valid! Ready to upload.
                </AlertDescription>
              </Alert>
            )}

            {uploadMutation.error && (
              <Alert variant="destructive" className="mt-4">
                <XCircle className="w-4 h-4" />
                <AlertDescription>{uploadMutation.error.message}</AlertDescription>
              </Alert>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setLocation("/")}>
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={
                  !file ||
                  !validateMutation.data?.valid ||
                  uploadMutation.isPending
                }
              >
                {uploadMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload and Process
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
