import { Package } from 'lucide-react';
import { cn, productGradient } from '@/lib/format';
import type { Product } from '@/types';

interface ProductThumbProps {
    product: Pick<Product, 'name' | 'image'> & { category?: { color?: string | null } | null };
    className?: string;
    iconClassName?: string;
}

export default function ProductThumb({ product, className, iconClassName }: ProductThumbProps) {
    if (product.image) {
        return (
            <div className={cn('overflow-hidden bg-slate-100', className)}>
                <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                />
            </div>
        );
    }

    return (
        <div
            className={cn(
                'flex items-center justify-center bg-gradient-to-br',
                productGradient(product.category?.color),
                className,
            )}
        >
            <Package className={cn('h-8 w-8 opacity-60', iconClassName)} />
        </div>
    );
}
