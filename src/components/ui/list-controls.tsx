import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
export const ListControls: React.FC<{
  search: string;
  onSearch: (v: string) => void;
  pageSize: number;
  onPageSizeChange: (n: number) => void;
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}> = ({
  search,
  onSearch,
  pageSize,
  onPageSizeChange,
  page,
  totalPages,
  onPageChange,
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-2 items-center justify-between mb-3">
      <div className="flex gap-2 items-center w-full md:w-1/2">
        <Input
          placeholder="Search..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>

      <div className="flex gap-2 items-center">
        <Select
          onValueChange={(v) => onPageSizeChange(Number(v))}
          defaultValue={String(pageSize)}
        >
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">5 / page</SelectItem>
            <SelectItem value="10">10 / page</SelectItem>
            <SelectItem value="20">20 / page</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            Prev
          </Button>
          <div className="px-3 py-1 border rounded">
            {page} / {totalPages || 1}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.min(totalPages || 1, page + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ListControls;
