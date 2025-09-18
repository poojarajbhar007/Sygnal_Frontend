import { Component, Inject, OnInit } from "@angular/core";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { ActivatedRoute, Router } from "@angular/router";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
import { UILoaderService } from "../../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../../shared/utilities/configuration";

@Component({
    selector: 'form-template-view-dialog',
    templateUrl: './form-template-view-dialog.component.html'
})

export class FormTemplateViewDialogComponent implements OnInit {

    public formHeaderId: number;
    public formHeaderAnswerId: number;

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;

    private dataList: [];

    constructor(public dialogRef: MatDialogRef<FormTemplateViewDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data
        , private router: Router
        , private route: ActivatedRoute
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public paginationService: PaginationConfigService) {
        this.formHeaderId = data.formHeaderId;
        this.formHeaderAnswerId = data.formHeaderAnswerId;
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit() {
        this.retrieveData();
    }

    retrieveData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formTemplateController + 'GetAllFromHeaderTemplates';
        const params = { 'formHeaderId': this.formHeaderId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.dataList = data.returnObject;
                        this.gridData = process(this.dataList, this.state);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });

    }

    navigate(id: number) {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['./dashboard/form-builder/form-template/form-template-view', { 'formHeaderTemplateId': id, 'formHeaderAnswerId': this.formHeaderAnswerId }])
        );
        window.open(url, '_blank');
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.dataList, this.state);
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }
}