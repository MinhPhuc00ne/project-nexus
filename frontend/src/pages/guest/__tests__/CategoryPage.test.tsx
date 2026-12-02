import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import CategoryPage from '../CategoryPage';

const mockGetCategoriesApi = vi.fn();

vi.mock('@/features/catalog/services/products.service', () => ({
  getCategoriesApi: (...args: unknown[]) => mockGetCategoriesApi(...args),
}));

describe('CategoryPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('renders skeletons while loading instead of flashing empty state', async () => {
    let resolveCats!: (value: unknown[]) => void;
    mockGetCategoriesApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCats = resolve;
        }),
    );

    const { container } = render(
      <MemoryRouter>
        <CategoryPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/no categories/i)).not.toBeInTheDocument();
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);

    resolveCats([
      {
        id: 'cat-1',
        name: 'Luxury Watches',
        slug: 'luxury-watches',
        level: 1,
        children: [{ id: 'cat-2', name: 'Chronographs', slug: 'chronographs', level: 2 }],
      },
    ]);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Luxury Watches' })).toBeInTheDocument();
    });
    expect(screen.getByRole('img', { name: 'Luxury Watches' })).toBeInTheDocument();
  });

  it('shows EmptyState CTA when search matches no categories and resets search', async () => {
    mockGetCategoriesApi.mockResolvedValue([
      { id: 'cat-1', name: 'Luxury Watches', slug: 'luxury-watches', level: 1, children: [] },
    ]);

    render(
      <MemoryRouter>
        <CategoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Luxury Watches' })).toBeInTheDocument();
    });

    const input = screen.getByRole('searchbox', {
      name: i18n.t('guest:categories.searchPlaceholder'),
    });
    fireEvent.change(input, { target: { value: 'nonexistent' } });

    expect(
      screen.getByText(i18n.t('guest:categories.emptyForKeyword', { keyword: 'nonexistent' })),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: i18n.t('guest:categories.viewAll') }));
    expect(screen.getByRole('link', { name: 'Luxury Watches' })).toBeInTheDocument();
  });
});
