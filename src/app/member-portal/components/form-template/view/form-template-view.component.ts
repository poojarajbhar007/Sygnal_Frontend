import { Component, Input, ViewChild } from '@angular/core';
import { FormHeaderTemplate } from '../models/form-header-template';
import { Router } from '@angular/router';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { PDFExportComponent } from '@progress/kendo-angular-pdf-export';
//import jsPDF from 'jspdf';
//import html2canvas from 'html2canvas';
//import $ from 'jquery';

@Component({
    selector: 'form-template-view-directive',
    templateUrl: './form-template-view.component.html'
})

export class FormTemplateViewComponent {
    public scale = 0.8;
    @Input() formHeaderTemplate: FormHeaderTemplate;
    @ViewChild('pdf') pdfExport: PDFExportComponent;

    constructor(private router: Router, private blockUIService: UILoaderService) {
    }

    generatePdf() {
        const pdfName = this.formHeaderTemplate.templateName + '.pdf';
        this.pdfExport.saveAs(pdfName);
    }

    //generatePdf() {
    //    const current = this;
    //    this.blockUIService.startBlockUILoader();
    //    const pdfName = this.formHeaderTemplate.templateName + '.pdf';
    //    const htmlWidth = $("#divformHeaderTemplate").width();
    //    const htmlHeight = $("#divformHeaderTemplate").height();
    //    const topLeftMargin = 10;
    //    const pdfWidth = htmlWidth + (topLeftMargin * 2);
    //    const pdfHeight = (pdfWidth * 1.5) + (topLeftMargin * 2);
    //    const canvasImageWidth = htmlWidth;
    //    const canvasImageHeight = htmlHeight;

    //    const totalPDFPages = Math.ceil(htmlHeight / pdfHeight) - 1;

    //    html2canvas($("#divformHeaderTemplate")[0], { allowTaint: true }).then(function (canvas) {
    //        canvas.getContext('2d');

    //        const imgData = canvas.toDataURL("image/jpeg", 1.0);
    //        const pdf = new jsPDF('p', 'pt', [pdfWidth, pdfHeight]);

    //        pdf.addImage(imgData, 'JPG', topLeftMargin, topLeftMargin, canvasImageWidth, canvasImageHeight);

    //        for (let i = 1; i <= totalPDFPages; i++) {
    //            pdf.addPage();
    //            const val = -(pdfHeight * i) + (topLeftMargin * 4) - 35;
    //            pdf.addImage(imgData, 'JPG', topLeftMargin, val, canvasImageWidth, canvasImageHeight);
    //        }

    //        pdf.save(pdfName);
    //        current.blockUIService.stopBlockUILoader();
    //    });
    //};


    //generatePdf() {
    //    this.getPDF();
    //    //const pdfName = this.formHeaderTemplate.templateName + '.pdf';
    //    //const data = document.getElementById('divformHeaderTemplate');
    //    //html2canvas(data).then(canvas => {
    //    //    const imgWidth = 208;
    //    //    const imgHeight = canvas.height * imgWidth / canvas.width;
    //    //    const contentDataURL = canvas.toDataURL('image/png')
    //    //    const pdf = new jsPDF('p', 'mm', 'a4');
    //    //    const position = 5;
    //    //    pdf.addImage(contentDataURL, 'PNG', 0, position, imgWidth, imgHeight);
    //    //    pdf.save(pdfName);
    //    //});


    //}
}