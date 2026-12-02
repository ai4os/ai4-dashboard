import {
    Directive,
    ElementRef,
    Input,
    HostListener,
    booleanAttribute,
    inject,
} from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';

@Directive({
    selector: '[appConditionalTooltip]',
    hostDirectives: [MatTooltip],
})
export class ConditionalTooltipDirective {
    @Input('appConditionalTooltip') set tooltipText(
        value: string | null | undefined
    ) {
        this.matTooltip.message = value || '';
    }

    @Input() set tooltipClass(value: string) {
        this.matTooltip.tooltipClass = value;
    }

    @Input({ transform: booleanAttribute }) tooltipFromContent = false;

    elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    matTooltip = inject(MatTooltip);

    @HostListener('mouseenter')
    onMouseEnter(): void {
        const element = this.elementRef.nativeElement;

        if (this.tooltipFromContent) {
            this.matTooltip.message = element.textContent?.trim() ?? '';
        }

        const isOverflowing =
            element.scrollWidth > element.clientWidth + 1 ||
            element.scrollHeight > element.clientHeight + 1;

        this.matTooltip.disabled = !isOverflowing;

        if (isOverflowing) {
            this.matTooltip.show();
        }
    }
}
