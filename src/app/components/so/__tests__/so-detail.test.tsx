import { render, screen, waitFor, cleanup, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SODetail } from '../so-detail';
import { useApp } from '../../context/AppContext';
import { useFinanceData } from '../../finance/useFinanceData';
import { useSalesOrdersQuery } from '../../../services/queries';
import { salesApi } from '../../../services/salesApi';
import { toast } from 'sonner';

afterEach(() => {
  cleanup();
});

// Partial mock for lucide-react to avoid SVG syntax errors in jest/vitest environment
// Mock lucide-react with explicit icon exports to prevent Vitest missing export errors
vi.mock('lucide-react', () => {
  const Icon = (props: any) => <div {...props} />;
  const iconNames = [
    'CheckCircle2', 'Clock', 'AlertCircle', 'FileText', 'Info', 'ExternalLink',
    'Package', 'ChevronDown', 'ChevronUp', 'ChevronLeft', 'ChevronRight',
    'Building2', 'Phone', 'Mail', 'MapPin', 'AlertTriangle', 'Edit', 'Copy',
    'Printer', 'Pencil', 'Hammer', 'Circle', 'Play', 'CheckSquare', 'XSquare',
    'Check', 'X', 'Image', 'Maximize2', 'ZoomIn', 'ZoomOut', 'RotateCw',
    'Download', 'Plus', 'Trash2', 'Save', 'Camera', 'Paperclip', 'MessageSquare',
    'Send', 'File', 'Upload', 'ArrowRight', 'CheckCircle', 'XCircle', 'User',
    'Box', 'Calendar', 'Hash', 'Receipt', 'QrCode', 'RefreshCw', 'Reply',
    'UserIcon', 'GripVertical', 'Link', 'DollarSign', 'Search', 'Eye',
    'UploadCloud', 'Banknote', 'List', 'History', 'Shield', 'ImageIcon',
    'Activity', 'PenTool', 'PlayCircle', 'PauseCircle', 'FileWarning',
    'ArrowLeft', 'ArrowRightLeft', 'ShoppingCart', 'UserPlus', 'Lock',
    'AppWindow', 'AlignLeft', 'Type', 'PanelBottom', 'Loader2'
  ];
  const mockExports: Record<string, any> = {};
  iconNames.forEach(name => {
    mockExports[name] = Icon;
  });
  return mockExports;
});

vi.mock('../../context/AppContext', () => ({ useApp: vi.fn() }));
vi.mock('../../finance/useFinanceData', () => ({ useFinanceData: vi.fn() }));

vi.mock('../../../services/financeApi', () => ({
  financeApi: { submitPaymentProof: vi.fn() },
}));
vi.mock('../../../services/salesApi', () => ({
  salesApi: {
    getQuotation: vi.fn(),
    convertQuotationToSalesOrder: vi.fn(),
  },
}));

const queryClient = new QueryClient();

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        {ui}
      </MemoryRouter>
    </QueryClientProvider>
  );
};

const { registeredOrder, customOrder, mockCustomer } = vi.hoisted(() => {
  const registered = {
    id: 'SO-2026-002', backendId: 'guid-so-2', soNumber: 'SO-2026-002',
    customerId: 'CUST-001', customerName: 'PT Maju Jaya',
    partNumber: 'PART-001', description: 'Shaft Diameter 20mm', quantity: 10, unit: 'pcs',
    deadline: '2026-07-15', status: 'Ready for Production', createdBy: 'backend', createdAt: '2026-07-01',
    backendDesignStatus: 'Approved', designApprovedAt: '2026-07-02',
    items: [{ id: 'item-2', productName: 'Shaft Diameter 20mm', productPartNumber: 'PART-001', quantity: 10, unit: 'pcs', unitPrice: 150000, notes: '' }],
    estimatedAmount: 1500000,
    materials: [{ id: 'mat-1', name: 'S45C Round Bar D20', spec: 'MAT-001', specification: 'MAT-001', quantity: 10, unit: 'batang' }],
  } as any;

  const custom = {
    id: 'SO-2026-001', backendId: 'guid-so-1', soNumber: 'SO-2026-001',
    isQuotation: false,
    customerId: 'CUST-001', customerName: 'PT Maju Jaya', partNumber: '-',
    description: 'Custom Jig Assembly', quantity: 2, unit: 'set', deadline: '2026-07-20',
    status: 'Pending Design', createdBy: 'Sales Staff', createdAt: '2026-07-01',
    designReference: 'INTERNAL_DESIGN', backendDesignStatus: 'PendingDesign',
    items: [{ id: 'item-1', productName: 'Custom Jig Assembly', productPartNumber: '-', quantity: 2, unit: 'set', unitPrice: 0, notes: '' }],
    estimatedAmount: 0,
  } as any;

  const customer = {
    code: 'CUST-001',
    name: 'PT Maju Jaya',
    contact: 'Budi (08123456789)'
  };
  
  return { registeredOrder: registered, customOrder: custom, mockCustomer: customer };
});

const { mockMutate } = vi.hoisted(() => ({ mockMutate: vi.fn() }));
vi.mock('../../../services/queries', () => {
  return {
    useProductsQuery: vi.fn().mockReturnValue({ data: [] }),
    useCustomersQuery: vi.fn().mockReturnValue({ data: [mockCustomer] }),
    useUsersQuery: vi.fn().mockReturnValue({ data: [] }),
    useQcInspectionsQuery: vi.fn().mockReturnValue({ data: [] }),
    useQcQueuesQuery: vi.fn().mockReturnValue({ data: [] }),
    useSalesOrdersQuery: vi.fn().mockReturnValue({ data: [registeredOrder, customOrder] }),
    useUpdateSalesOrderMutation: vi.fn().mockReturnValue({ mutate: mockMutate }),
    useDeleteSalesOrderMutation: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
    useUpdateCustomerMutation: vi.fn().mockReturnValue({ mutate: vi.fn() }),
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useSalesOrdersQuery).mockReturnValue({ data: [registeredOrder, customOrder] } as ReturnType<typeof useSalesOrdersQuery>);
  vi.mocked(useApp).mockReturnValue({
    salesOrders: [customOrder, registeredOrder],
    customers: [mockCustomer],
    productCatalog: [{ id: 'prod-1', partNumber: 'PART-001', description: 'Shaft Diameter 20mm', materialSpec: 'S45C', unit: 'pcs', bomItems: [] }],
    currentUser: { id: 'u1', role: 'Sales', name: 'Sales Staff' },
    users: [], purchasingRequests: [],
    updateSalesOrder: vi.fn(), updateCustomer: vi.fn(), refreshBackendData: vi.fn(),
  } as any);
  vi.mocked(useFinanceData).mockReturnValue({ invoices: [], payments: [], refresh: vi.fn(), isLoading: false } as any);
});

describe('SODetail Component', () => {
  const onNavigate = vi.fn();

  it('renders basic details correctly', async () => {
    renderWithProviders(<SODetail orderId="SO-2026-002" onNavigate={onNavigate} />);
    await waitFor(() => {
      const elements = screen.getAllByText('PT Maju Jaya');
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('renders invoice section', async () => {
    renderWithProviders(<SODetail orderId="SO-2026-002" onNavigate={onNavigate} />);
    await waitFor(() => expect(screen.getByText('Informasi Invoice')).toBeInTheDocument());
  });

  it('prints each product with its own description, part number, and quantity', () => {
    const order = {
      ...registeredOrder,
      description: 'Bearing housing',
      quantity: 6,
      items: [
        { id: 'housing', productName: 'Bearing housing', productPartNumber: 'PRD-189', quantity: 1, unit: 'PCS' },
        { id: 'support', productName: 'Support', productPartNumber: 'PRD-193', quantity: 5, unit: 'PCS' },
      ],
    };
    vi.mocked(useSalesOrdersQuery).mockReturnValue({ data: [order] } as ReturnType<typeof useSalesOrdersQuery>);

    const { container } = renderWithProviders(<SODetail orderId={order.id} onNavigate={onNavigate} />);
    const rows = container.querySelectorAll('.print-area tbody tr');
    expect(rows).toHaveLength(2);
    order.items.forEach((item, index) => {
      const row = within(rows[index] as HTMLElement);
      expect(row.getByText(item.productName)).toBeInTheDocument();
      expect(row.getByText(`Part No: ${item.productPartNumber}`)).toBeInTheDocument();
      expect(row.getByText(`${item.quantity} ${item.unit}`)).toBeInTheDocument();
    });
  });

  it('shows Workflow Pipeline for both custom and registered orders', async () => {
    renderWithProviders(<SODetail orderId="SO-2026-001" onNavigate={onNavigate} />);
    await waitFor(() => expect(screen.getByText('Workflow Pipeline')).toBeInTheDocument());
  });

  it('shows design source info for custom/internal design SO', async () => {
    renderWithProviders(<SODetail orderId="SO-2026-001" onNavigate={onNavigate} />);
    await waitFor(() => expect(screen.getByText('Butuh Desain Engineering Internal')).toBeInTheDocument());
  });

  it('shows BOM section for registered product', async () => {
    renderWithProviders(<SODetail orderId="SO-2026-002" onNavigate={onNavigate} />);
    await waitFor(() => expect(screen.getByText('Bill of Materials (Kebutuhan Bahan)')).toBeInTheDocument());
  });

  it('can enter edit mode and save quantity changes', async () => {
    renderWithProviders(<SODetail orderId="SO-2026-001" onNavigate={onNavigate} />);
    
    // Ensure data is loaded
    await waitFor(() => expect(screen.getAllByText('PT Maju Jaya').length).toBeGreaterThan(0));

    // Enter edit mode
    const editBtn = screen.getByText('Edit');
    editBtn.click();

    // Change quantity from 10 to 16
    const qtyInput = await screen.findByRole('spinbutton');
    fireEvent.change(qtyInput, { target: { value: '16' } });

    // Click Simpan Perubahan
    const saveBtns = screen.getAllByText('Simpan Perubahan');
    fireEvent.click(saveBtns[0]);

    // Verify mutation was called with updated quantity
    expect(mockMutate).toHaveBeenCalledWith(expect.objectContaining({
      id: 'guid-so-1',
      data: expect.objectContaining({
        quantity: 16
      })
    }));
  });

  it('converts a won quotation without asking for DP fields', async () => {
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    const quotation = {
      id: 'QU-2026-010', backendId: 'd4626d81-a742-4d9f-98b7-8a3c37c9d6f1', soNumber: 'QU-2026-010',
      isQuotation: true, customerId: 'CUST-001', customerName: 'PT Maju Jaya',
      partNumber: 'PART-010', description: 'Custom Part', quantity: 1, unit: 'pcs',
      deadline: '2026-07-30', status: 'Approved', backendStatus: 'won', estimatedAmount: 1000,
      items: [], materials: [],
    } as any;
    vi.mocked(useSalesOrdersQuery).mockReturnValue({ data: [quotation] } as any);
    vi.mocked(salesApi.getQuotation).mockResolvedValue({
      id: quotation.backendId, quotationNumber: quotation.soNumber, customerId: 'customer-guid',
      customerCode: 'CUST-001', customerName: 'PT Maju Jaya', deadline: quotation.deadline,
      status: 'won', designSource: 'CustomerProvided', engineeringReviewRequired: false,
      estimatedAmount: 1000, items: [], bomItems: [], revisions: [], createdAtUtc: '', updatedAtUtc: '',
    } as any);
    vi.mocked(salesApi.convertQuotationToSalesOrder).mockResolvedValue({ id: 'new-so-guid', soNumber: 'SO-2026-010' } as any);

    renderWithProviders(<SODetail orderId={quotation.id} onNavigate={onNavigate} />);

    expect(await screen.findByText('Workflow Quotation')).toBeInTheDocument();
    expect(screen.queryByLabelText('DP Percentage')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('DP Due Date')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Convert ke Sales Order' }));

    await waitFor(() => expect(salesApi.convertQuotationToSalesOrder).toHaveBeenCalledWith(quotation.backendId));
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith(expect.objectContaining({ queryKey: ['salesOrders'] })));
    expect(onNavigate).toHaveBeenCalledWith('so-detail', 'SO-2026-010');
    invalidateQueries.mockRestore();
  });

  it('preserves Sales Order identity and labels when opened by backendId or refreshed (Test A4)', async () => {
    const waitingPricingSo = {
      id: 'SO-2026-0042',
      backendId: '11111111-2222-3333-4444-555555555555',
      soNumber: 'SO-2026-0042',
      isQuotation: false,
      customerId: 'CUST-001',
      customerName: 'PT Maju Jaya',
      partNumber: 'PART-042',
      description: 'Precision Shaft',
      quantity: 10,
      unit: 'PCS',
      deadline: '2026-08-15',
      status: 'Waiting Pricing',
      backendStatus: 'Draft',
      backendDesignStatus: 'Approved',
      createdBy: 'backend',
      createdAt: '2026-08-01',
      items: [{ id: 'item-42', productName: 'Precision Shaft', productPartNumber: 'PART-042', quantity: 10, unit: 'PCS', unitPrice: 0 }],
    } as any;
    vi.mocked(useSalesOrdersQuery).mockReturnValue({ data: [waitingPricingSo] } as any);

    const { rerender } = renderWithProviders(<SODetail orderId={waitingPricingSo.backendId} onNavigate={onNavigate} />);

    await waitFor(() => {
      expect(screen.getAllByText('SO-2026-0042').length).toBeGreaterThan(0);
    });
    expect(screen.getByText('No. SO')).toBeInTheDocument();
    expect(screen.getByText('No. SO / PO')).toBeInTheDocument();
    expect(screen.queryByText('No. Quotation')).not.toBeInTheDocument();
    expect(salesApi.getQuotation).not.toHaveBeenCalled();

    // Simulate page refresh / re-render
    rerender(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <SODetail orderId="SO-2026-0042" onNavigate={onNavigate} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getAllByText('SO-2026-0042').length).toBeGreaterThan(0);
    expect(screen.getByText('No. SO')).toBeInTheDocument();
    expect(screen.queryByText('No. Quotation')).not.toBeInTheDocument();
  });

  it('surfaces duplicate conversion error and does not navigate when conversion fails (Test C2)', async () => {
    const toastErrorSpy = vi.spyOn(toast, 'error');
    const quotation = {
      id: 'QU-2026-011', backendId: 'e5626d81-a742-4d9f-98b7-8a3c37c9d6f2', soNumber: 'QU-2026-011',
      isQuotation: true, customerId: 'CUST-001', customerName: 'PT Maju Jaya',
      partNumber: 'PART-011', description: 'Custom Part', quantity: 1, unit: 'pcs',
      deadline: '2026-07-30', status: 'Approved', backendStatus: 'won', estimatedAmount: 1000,
      items: [], materials: [],
    } as any;
    vi.mocked(useSalesOrdersQuery).mockReturnValue({ data: [quotation] } as any);
    vi.mocked(salesApi.getQuotation).mockResolvedValue({
      id: quotation.backendId, quotationNumber: quotation.soNumber, customerId: 'customer-guid',
      customerCode: 'CUST-001', customerName: 'PT Maju Jaya', deadline: quotation.deadline,
      status: 'won', designSource: 'CustomerProvided', engineeringReviewRequired: false,
      estimatedAmount: 1000, items: [], bomItems: [], revisions: [], createdAtUtc: '', updatedAtUtc: '',
    } as any);
    vi.mocked(salesApi.convertQuotationToSalesOrder).mockRejectedValueOnce(
      new Error('Quotation QU-2026-011 has already been converted to Sales Order SO-2026-011.')
    );

    renderWithProviders(<SODetail orderId={quotation.id} onNavigate={onNavigate} />);

    expect(await screen.findByText('Workflow Quotation')).toBeInTheDocument();
    expect(screen.getAllByText('No. Quotation').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Convert ke Sales Order' }));

    await waitFor(() => {
      expect(toastErrorSpy).toHaveBeenCalledWith(expect.stringMatching(/already been converted/i));
    });
    expect(onNavigate).not.toHaveBeenCalled();
    toastErrorSpy.mockRestore();
  });

  it('displays inherited Engineer assignment and structured BOM on converted Sales Order detail and retains both after refresh', async () => {
    const convertedSo = {
      id: 'SO-2026-003',
      backendId: '33333333-4444-5555-6666-777777777777',
      soNumber: 'SO-2026-003',
      isQuotation: false,
      customerId: 'CUST-001',
      customerName: 'PT Bahagia Abadi',
      customerEmail: 'indah@abadi.com',
      partNumber: 'test2',
      description: 'test2',
      quantity: 2,
      unit: 'PCS',
      deadline: '2026-11-13',
      status: 'Waiting Payment',
      backendStatus: 'WaitingPayment',
      backendDesignStatus: 'Approved',
      assignedTo: '30000000-0000-0000-0000-000000000004',
      assignedName: 'Engineering User',
      designAssignedTo: '30000000-0000-0000-0000-000000000004',
      designAssignedName: 'Engineering User',
      estimatedAmount: 400000,
      isCostingCompleted: true,
      createdBy: 'backend',
      createdAt: '2026-11-11',
      items: [
        {
          id: 'so-item-003',
          productName: 'test2',
          productPartNumber: 'test2',
          quantity: 2,
          unit: 'PCS',
          unitPrice: 200000,
        },
      ],
      materials: [
        {
          id: 'quo-bom-1',
          code: 'MAT-001',
          name: 'Bor 2mm',
          spec: 'HSS M2',
          specification: 'HSS M2',
          quantity: 20,
          unit: 'PCS',
        },
      ],
    } as any;

    vi.mocked(useSalesOrdersQuery).mockReturnValue({ data: [convertedSo] } as any);

    const { rerender } = renderWithProviders(<SODetail orderId="SO-2026-003" onNavigate={onNavigate} />);

    expect(await screen.findByText('Bill of Materials (Kebutuhan Bahan)')).toBeInTheDocument();
    expect(screen.queryByText('Belum ada data material.')).not.toBeInTheDocument();
    expect(screen.getByText('MAT-001')).toBeInTheDocument();
    expect(screen.getByText('Bor 2mm')).toBeInTheDocument();
    expect(screen.getByText('HSS M2')).toBeInTheDocument();
    expect(screen.getByText('20 PCS')).toBeInTheDocument();
    expect(screen.getByText('Engineering User')).toBeInTheDocument();

    // Simulate page refresh / re-render
    rerender(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <SODetail orderId="SO-2026-003" onNavigate={onNavigate} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.queryByText('Belum ada data material.')).not.toBeInTheDocument();
    expect(screen.getByText('MAT-001')).toBeInTheDocument();
    expect(screen.getByText('Bor 2mm')).toBeInTheDocument();
    expect(screen.getByText('Engineering User')).toBeInTheDocument();
  });
});
