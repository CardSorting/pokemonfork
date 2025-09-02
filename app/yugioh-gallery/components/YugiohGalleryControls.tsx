'use client';

import { 
  Box, 
  Typography, 
  Stack, 
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl
} from '@mui/material';

interface YugiohGalleryControlsProps {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  sortBy: 'name' | 'date' | 'likes';
  setSortBy: (value: 'name' | 'date' | 'likes') => void;
  sortOrder: 'asc' | 'desc';
  setSortOrder: (value: 'asc' | 'desc') => void;
  viewMode: 'grid' | 'list';
  setViewMode: (value: 'grid' | 'list') => void;
  showFilters: boolean;
  setShowFilters: (value: boolean) => void;
  showEditMenu: boolean;
  setShowEditMenu: (value: boolean) => void;
}

export const YugiohGalleryControls = ({
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  viewMode,
  setViewMode,
  showFilters,
  setShowFilters,
  showEditMenu,
  setShowEditMenu
}: YugiohGalleryControlsProps) => {
  return (
    <Stack spacing={3}>
      <Stack 
        direction={{ xs: "column", md: "row" }} 
        spacing={{ xs: 2, md: 2 }} 
        alignItems={{ xs: "stretch", md: "flex-start" }}
      >
        <Box sx={{ flex: 1, maxWidth: { md: 400 }, width: '100%' }}>
          <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: 'text.secondary', height: 20 }}>
            Search Yu-Gi-Oh Cards
          </Typography>
          <TextField
            placeholder="Search by name, type, or attribute..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            fullWidth
            size="small"
            sx={{
              height: 40,
              '& .MuiOutlinedInput-root': {
                height: 40,
                borderRadius: 2,
                bgcolor: 'grey.50'
              }
            }}
          />
        </Box>
        
        <Stack 
          direction={{ xs: "column", sm: "row" }} 
          spacing={2} 
          sx={{ 
            minWidth: { sm: 'fit-content' },
            width: { xs: '100%', sm: 'auto' }
          }}
        >
          <Box sx={{ minWidth: { xs: '100%', sm: 160 } }}>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: 'text.secondary', height: 20 }}>
              Sort
            </Typography>
            <FormControl size="small" fullWidth>
              <Select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [sort, order] = e.target.value.split('-');
                  setSortBy(sort as any);
                  setSortOrder(order as any);
                }}
                displayEmpty
                sx={{
                  height: 40,
                  borderRadius: 2,
                  bgcolor: 'grey.50',
                  '& .MuiSelect-select': {
                    padding: '8px 14px',
                    display: 'flex',
                    alignItems: 'center'
                  }
                }}
              >
                <MenuItem value="date-desc">Newest First</MenuItem>
                <MenuItem value="date-asc">Oldest First</MenuItem>
                <MenuItem value="name-asc">Name A-Z</MenuItem>
                <MenuItem value="name-desc">Name Z-A</MenuItem>
                <MenuItem value="likes-desc">Most Liked</MenuItem>
                <MenuItem value="likes-asc">Least Liked</MenuItem>
              </Select>
            </FormControl>
          </Box>

          <Box sx={{ minWidth: { xs: '100%', sm: 130 } }}>
            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: 'text.secondary', height: 20 }}>
              View
            </Typography>
            <Stack direction="row" spacing={0.5}>
              <Button
                variant={viewMode === 'grid' ? 'contained' : 'outlined'}
                onClick={() => setViewMode('grid')}
                size="small"
                sx={{ 
                  flex: 1,
                  height: 40,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  minWidth: 0
                }}
              >
                Grid
              </Button>
              <Button
                variant={viewMode === 'list' ? 'contained' : 'outlined'}
                onClick={() => setViewMode('list')}
                size="small"
                sx={{ 
                  flex: 1,
                  height: 40,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  minWidth: 0
                }}
              >
                List
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Stack>

      <Stack 
        direction={{ xs: "column", sm: "row" }} 
        spacing={2}
        sx={{ width: '100%' }}
      >
        <Button
          onClick={() => setShowFilters(!showFilters)}
          variant={showFilters ? "contained" : "outlined"}
          size="small"
          sx={{ 
            height: 40,
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600,
            flex: { xs: 1, sm: 'none' },
            minWidth: { sm: 100 }
          }}
        >
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </Button>

        <Button
          onClick={() => setShowEditMenu(!showEditMenu)}
          variant={showEditMenu ? "contained" : "outlined"}
          size="small"
          sx={{ 
            height: 40,
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600,
            flex: { xs: 1, sm: 'none' },
            minWidth: { sm: 100 }
          }}
        >
          {showEditMenu ? 'Hide Edit' : 'Show Edit'}
        </Button>
      </Stack>
    </Stack>
  );
};