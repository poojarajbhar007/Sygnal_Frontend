import { OnInit, Component, Input, EventEmitter, Output, SimpleChanges, ViewChild, ElementRef } from '@angular/core';
import { UntypedFormBuilder } from '@angular/forms';
import * as _ from 'underscore';
import { ComponentBase } from '../common/component-base.component';
import SignaturePad from 'signature_pad';

@Component({
    selector: 'signature-pad-directive',
    templateUrl: './signature-pad.component.html',
    styleUrls: ['./signature-pad.component.scss']
})

export class SignaturePadSharedComponent extends ComponentBase implements  OnInit {

    @ViewChild('canvas', { static: true }) canvas: ElementRef;
    @Input() value: any;
    @Input('savedSignature') savedSignature: any;
    @Input('savedSignatureDisable') savedSignatureDisable: boolean = false;
    @Input('signaturePadContainer') signaturePadContainer: any;
    @Output() valueChange = new EventEmitter<any>();
    savedSignatureLoaded: boolean = false;
    signaturePad: SignaturePad;

    public signaturePadOptions: Object = {
        'minWidth': 5,
        'canvasWidth': 500,
        'canvasHeight': 300,
        'backgroundColor': '#fff'
    };

    constructor(public fb: UntypedFormBuilder) { super(fb) }

    ngOnInit(): void {
        this.signaturePad = new SignaturePad(this.canvas.nativeElement);
        this.addBranchingControllers(this.value);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (this.signaturePadContainer && this.savedSignature && !this.savedSignatureLoaded) {
            this.signaturePadContainer.fromDataURL(atob(this.savedSignature));
            this.value = this.savedSignature;
            this.valueChange.emit(this.savedSignature);
           
            this.savedSignatureLoaded = true;
        }

        if (this.savedSignatureDisable && this.signaturePad) {
            this.signaturePad.off();
        }
    }

    //ngOnChanges(changes: SimpleChanges) {

    //    if (changes['savedSignature']) {

    //        if (!_.isEmpty(this.savedSignature)) {
    //            this.signaturePadContainer.fromDataURL(atob(this.savedSignature));
    //            this.value = this.savedSignature;
    //            this.valueChange.emit(this.savedSignature);
    //        }
    //    }
    //}

    ngAfterViewInit() {

        //displaying saved signatures
        this.signaturePadContainer = this.signaturePad;
        if (!_.isEmpty(this.savedSignature)) {
            this.signaturePadContainer.fromDataURL(atob(this.savedSignature));
            this.value = this.savedSignature;
            this.valueChange.emit(this.savedSignature);
            this.savedSignatureLoaded = true;
        }

        if (this.savedSignatureDisable && this.signaturePad) {
            this.signaturePad.off();
        }
    }

    drawComplete() {
        // will be notified of onEnd event
        this.value = btoa(this.signaturePad.toDataURL());
        this.valueChange.emit(btoa(this.signaturePad.toDataURL()));

    }

    drawStart() {
        // will be notified of onBegin event
    }

    clearSignaturePad() {
        //clearing signature pad
        this.signaturePad.clear();
    }

}