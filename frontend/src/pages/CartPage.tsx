import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import type { RootState, AppDispatch } from '../app/store';
import { updateQuantity, removeSelected } from '../features/cart/cartSlice';
import { useState } from 'react';
import { Stepper } from '../components/molecules/Stepper';
import { TableScrollWrapper } from '../components/molecules/DataTable';
import { Button } from '../components/atoms/Button';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../components/FallbackImage';

export const CartPage = () => {
  const { items } = useSelector((state: RootState) => state.cart);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const handleQuantityChange = (productId: string, quantity: number) => {
    dispatch(updateQuantity({ productId, quantity }));
  };

  const handleToggleSelect = (productId: string) => {
    setSelectedItems((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleRemoveSelected = () => {
    dispatch(removeSelected(selectedItems));
    setSelectedItems([]);
  };

  const grandTotal = items.reduce(
    (total, item) => total + (item.product.inr || 0) * item.quantity,
    0
  );

  return (
    <div className="min-h-0">
      <section className="ftco-section pb-3">
        <div className="container px-2 px-md-3 mx-auto max-w-7xl">
          <div className="mb-4 md:mb-6">
            <Stepper
              currentStep={1}
              steps={[
                { number: 1, label: 'My Cart', route: '/cart' },
                { number: 2, label: 'Create Requisition', route: '/create-requisition' },
                { number: 3, label: 'Review & Confirm', route: '/summary' },
                { number: 4, label: 'Thank You', route: '/listings' },
              ]}
            />
          </div>

          <div className="row">
            <div className="col-12">
              <div className="mb-4">
                <h6 className="mb-0 text-sm md:text-base lg:text-lg font-medium">Your Cart</h6>
              </div>
              <div className="card w-100 overflow-hidden">
                <div className="card-body p-3 p-md-4">
                  <TableScrollWrapper modal className="overflow-x-auto">
                    <table className="table table-bottom-border align-middle m-0 w-full min-w-[560px]">
                      <thead>
                        <tr>
                          <th className="text-sm md:text-base py-2 pe-1 w-10"></th>
                          <th className="text-sm md:text-base py-2">Image</th>
                          <th className="text-sm md:text-base py-2">Item</th>
                          <th className="text-sm md:text-base py-2">Qty.</th>
                          <th className="text-end text-sm md:text-base py-2">Price</th>
                          <th className="text-end text-sm md:text-base py-2">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-8 text-sm md:text-base text-muted">
                              Your cart is empty
                            </td>
                          </tr>
                        ) : (
                          items.map((item) => {
                            const amount = (item.product.inr || 0) * item.quantity;
                            return (
                              <tr key={item.product.id} className="align-middle">
                                <td className="py-2 py-md-3 pe-1">
                                  <input
                                    type="checkbox"
                                    id={`itemrow-${item.product.id}`}
                                    className="form-check-input"
                                    checked={selectedItems.includes(item.product.id)}
                                    onChange={() => handleToggleSelect(item.product.id)}
                                    aria-label={`Select ${item.product.name}`}
                                  />
                                </td>
                                <td className="py-2 py-md-3">
                                  <FallbackImage
                                    src={item.product.imageUrl || DEFAULT_PRODUCT_IMAGE}
                                    className="img-fluid border rounded"
                                    width="50"
                                    height="50"
                                    alt=""
                                  />
                                </td>
                                <td className="py-2 py-md-3 text-sm md:text-base">{item.product.name}</td>
                                <td className="py-2 py-md-3">
                                  <input
                                    type="number"
                                    value={item.quantity}
                                    min={0}
                                    className="form-control d-inline-block min-w-[5rem] w-24 py-2 px-2 text-sm md:text-base"
                                    onChange={(e) =>
                                      handleQuantityChange(
                                        item.product.id,
                                        parseInt(e.target.value, 10) || 0
                                      )
                                    }
                                    aria-label={`Quantity for ${item.product.name}`}
                                  />
                                </td>
                                <td className="text-end py-2 py-md-3 text-sm md:text-base">
                                  {item.product.inr?.toFixed(2) || '0.00'}
                                </td>
                                <td className="text-end py-2 py-md-3 text-sm md:text-base">{amount.toFixed(2)}</td>
                              </tr>
                            );
                          })
                        )}
                        {items.length > 0 && (
                          <tr>
                            <td colSpan={5} className="text-end py-3 py-md-4">
                              <strong className="text-sm md:text-base">Grand Total (INR):</strong>
                            </td>
                            <td className="text-end py-3 py-md-4">
                              <strong className="text-sm md:text-base">{grandTotal.toFixed(2)}</strong>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </TableScrollWrapper>
                </div>
              </div>

              <div className="row g-2 g-md-3 mt-3 mt-md-4">
                <div className="col-12 col-md-6">
                  <div className="d-flex flex-column flex-sm-row flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="contained"
                      color="primary"
                      size="medium"
                      className="flex-grow-1 flex-sm-grow-0"
                      onClick={() => navigate('/categories')}
                    >
                      Add More Items
                    </Button>
                    <Button
                      type="button"
                      variant={selectedItems.length > 0 ? 'contained' : 'outline-secondary'}
                      color={selectedItems.length > 0 ? 'error' : 'secondary'}
                      size="medium"
                      onClick={() => selectedItems.length > 0 && handleRemoveSelected()}
                      disabled={selectedItems.length === 0}
                    >
                      Remove Selected {selectedItems.length > 0 && `(${selectedItems.length})`}
                    </Button>
                  </div>
                </div>
                <div className="col-12 col-md-6 d-flex justify-content-start justify-content-md-end">
                  <Button
                    type="button"
                    variant="contained"
                    color="success"
                    size="medium"
                    className="w-100 w-md-auto"
                    onClick={() => navigate('/create-requisition')}
                  >
                    Create Requisition
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
