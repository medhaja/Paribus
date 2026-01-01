import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Upload, RefreshCw, FileText, CheckCircle, XCircle, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data: batches, isLoading, refetch } = trpc.hospitals.listBatches.useQuery(undefined, {
    enabled: !!user,
  });

  if (authLoading) {
    return <DashboardLayout>Loading...</DashboardLayout>;
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-500 text-white"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      case "processing":
        return <Badge className="bg-blue-500 text-white"><Clock className="w-3 h-3 mr-1" />Processing</Badge>;
      case "partial":
        return <Badge className="bg-yellow-500 text-white">Partial</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Hospital Bulk Processing</h1>
            <p className="text-muted-foreground mt-1">
              Upload and manage hospital records in bulk
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => setLocation("/upload")}>
              <Upload className="w-4 h-4 mr-2" />
              Upload CSV
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
            <p className="text-muted-foreground mt-4">Loading batches...</p>
          </div>
        ) : batches && batches.length > 0 ? (
          <div className="grid gap-4">
            {batches.map((batch) => (
              <Card
                key={batch.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setLocation(`/batch/${batch.batchId}`)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Batch {batch.batchId.slice(0, 8)}
                      </CardTitle>
                      <CardDescription>
                        Created {formatDistanceToNow(new Date(batch.createdAt), { addSuffix: true })}
                      </CardDescription>
                    </div>
                    {getStatusBadge(batch.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Total Hospitals</p>
                      <p className="text-2xl font-bold">{batch.totalHospitals}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Processed</p>
                      <p className="text-2xl font-bold text-green-600">{batch.processedHospitals}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Failed</p>
                      <p className="text-2xl font-bold text-red-600">{batch.failedHospitals}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Processing Time</p>
                      <p className="text-2xl font-bold">
                        {batch.processingTimeSeconds ? `${batch.processingTimeSeconds}s` : "-"}
                      </p>
                    </div>
                  </div>
                  {batch.batchActivated === 1 && (
                    <div className="mt-4 flex items-center text-green-600 text-sm">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Batch activated successfully
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No batches yet</h3>
              <p className="text-muted-foreground mb-4">
                Upload your first CSV file to start processing hospital records
              </p>
              <Button onClick={() => setLocation("/upload")}>
                <Upload className="w-4 h-4 mr-2" />
                Upload CSV
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
