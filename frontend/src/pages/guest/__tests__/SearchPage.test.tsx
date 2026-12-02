import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import SearchPage from '../SearchPage';

const mockGetCategoriesApi = vi.fn();
const mockGetProductsPage = vi.fn();

vi.mock('@/features/catalog/services/products.service', () => ({
  getCategoriesApi: (...args: unknown[]) => mockGetCategoriesApi(...args),
  getProductsPage: (...args: unknown[]) => mockGetProductsPage(...args),
}));

function LocationEcho() {
  const loc = useLocation();
  return <div data-testid="location-search">{loc.search}</div>;
}

function renderSearchPage(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/search"
          element={
            <>
              <SearchPage />
              <LocationEcho />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('SearchPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockGetCategoriesApi.mockResolvedValue([
      { id: 'cat-1', name: 'Watches', slug: 'watches', level: 1, children: [] },
    ]);
    mockGetProductsPage.mockResolvedValue({
      items: [
        {
          id: 'prod-1',
          name: 'Chrono Watch',
          brand: 'NEXUS',
          price: 1500000,
          formattedPrice: '1.500.000 ₫',
          stock: 5,
          images: ['https://cdn.example.com/watch.webp'],
          shop: { name: 'Watch Store', verified: true },
          description: 'Precision watch',
          specs: {},
        },
      ],
      total: 24,
      page: 2,
      limit: 12,
      totalPages: 2,
    });
    await i18n.changeLanguage('en');
  });

  it('reads URL ?page=2, ?q=, ?categoryId=, and ?sortBy= and passes page=2 to getProductsPage', async () => {
    renderSearchPage('/search?q=chrono&categoryId=cat-1&sortBy=best_selling&page=2');

    await waitFor(() => {
      expect(mockGetProductsPage).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'chrono',
          categoryId: 'cat-1',
          sortBy: 'best_selling',
          page: 2,
        }),
      );
    });
  });

  it('debounces search input by 300ms, updates ?q=, and resets page to 1', async () => {
    vi.useFakeTimers();
    try {
      renderSearchPage('/search?page=2');

      const searchInput = screen.getByRole('searchbox', {
        name: i18n.t('guest:search.inputPlaceholder'),
      });
      fireEvent.change(searchInput, { target: { value: 'camera' } });

      expect(screen.getByTestId('location-search')).toHaveTextContent('?page=2');

      await act(async () => {
        vi.advanceTimersByTime(320);
      });

      expect(screen.getByTestId('location-search')).toHaveTextContent('?q=camera');
      expect(screen.getByTestId('location-search').textContent).not.toContain('page=2');
    } finally {
      vi.useRealTimers();
    }
  });

  it('removes individual filter chips and clears all filters from EmptyState CTA', async () => {
    mockGetProductsPage.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    renderSearchPage(
      '/search?categoryId=cat-1&categoryName=Watches&city=H%C3%A0+N%E1%BB%99i&page=2',
    );

    await waitFor(() => {
      expect(screen.getByText(i18n.t('guest:catalog.emptyTitle'))).toBeInTheDocument();
    });

    const removeCityBtn = screen.getByRole('button', {
      name: i18n.t('guest:search.removeFilter', {
        label: i18n.t('guest:search.badgeCity', { city: 'Hà Nội' }),
      }),
    });
    fireEvent.click(removeCityBtn);

    await waitFor(() => {
      expect(screen.getByTestId('location-search').textContent).not.toContain('city=');
      expect(screen.getByTestId('location-search').textContent).toContain('categoryId=cat-1');
    });

    const clearButtons = screen.getAllByRole('button', {
      name: i18n.t('guest:catalog.clearFiltersCta'),
    });
    fireEvent.click(clearButtons[clearButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByTestId('location-search')).toHaveTextContent('');
    });
  });
});
