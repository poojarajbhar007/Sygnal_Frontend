import { Component, OnInit } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';


@Component({
    selector: 'hr-forms-selection-dialog',
    templateUrl: './hr-forms-selection-dialog.component.html',
    styleUrls: ['./hr-forms-selection-dialog.component.scss']
})
export class HrFormsSelectionDialogComponent implements OnInit {


    public gridData: GridDataResult;
    public model: any[];
    private languageFileObject: any;
    public employeeId: any;
    public employeeItemId: number;

    public selectableSettings: SelectableSettings = {
        checkboxOnly: false,
        mode: 'single',
        drag: false
    };

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    constructor(public dialog: MatDialogRef<HrFormsSelectionDialogComponent>,
        public _paginationService: PaginationConfigService,
        private configService: Configuration,
        private confirmationDialog: MatDialog,
        private blockUIService: UILoaderService,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService
    ) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.languageFileObject = this.configService.languageFileObject;
    }
    ngOnInit(): void {
        this.intializeComponents();
        this.getAgreementForms()
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.model, this.state);
    }

    selectItem(dataItem: any) {

        this.dialog.close(dataItem);
    }

    intializeComponents() {

        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;

    }

    getAgreementForms() {

        this.gridData = process(this.model, this.state);
    }

    onItemClick(event: any) {

        let formHeaderId = Number(event.id);
        let formHeaderName = event.name;

        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.Employee.ConfirmationMessage.replace("*", formHeaderName),
            buttonOne: this.languageFileObject.default.App.Dashboard.Employee.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.Employee.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.issueRfiForm(formHeaderId); } });

    }

    issueRfiForm(formHeaderId: number) {

        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.hrFormController + this.configService.issueHrForm;
        const employeeItemHrFormHeader: any = {
            "employeeItemId": this.employeeItemId,
            "employeeId": this.employeeId,
            "formHeaderId": formHeaderId
        };
        this._dataService.getAllByPost<any>(actionUrl, employeeItemHrFormHeader)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.dialog.close();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }




}

