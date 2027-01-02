import Invoice from '../../../../shared/ui/components/(storefront)/Invoice/Invoice';
import { useAuth } from '../../hooks/useAuth';

const OrderReceipt = ({ order, onClose }) => {
  const { user } = useAuth();

  return <Invoice order={order} customer={user} onClose={onClose} />;
};

export default OrderReceipt;
