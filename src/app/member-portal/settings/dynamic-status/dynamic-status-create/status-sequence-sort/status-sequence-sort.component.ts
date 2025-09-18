import { Component, Inject, OnInit } from "@angular/core";
import { UntypedFormBuilder } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { finalize } from "rxjs/operators";
import { DataService } from "../../../../../../shared/services/global/data.service";
import { FormHandlerService } from "../../../../../../shared/services/global/form-handler.service";
import { NotificationHandlerService } from "../../../../../../shared/services/global/notification.service";
import { UILoaderService } from "../../../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../../../shared/utilities/configuration";
import * as _ from 'underscore';
import { CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { DynamicStatusCreateComponent } from "../dynamic-status-create.component";

@Component({
    selector: 'status-sequence-sort',
    templateUrl: './status-sequence-sort.component.html',
    styleUrls: ['status-sequence-sort.component.scss']
})

export class StatusSequenceSortComponent implements OnInit {
    public statusList: any[];
    public statusTypeId: number;
    public statusTypeName: string;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService,
        private fb: UntypedFormBuilder, private _dialogRef: MatDialogRef<StatusSequenceSortComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
    }

    ngOnInit(): void {
            this.statusTypeId = this.data.statusTypeId;

        this.loadDynamicStatusList();
    }

    drop(event: CdkDragDrop<string[]>) {
        if (event.previousContainer === event.container) {
            moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
        } else {
            transferArrayItem(event.previousContainer.data,
                event.container.data,
                event.previousIndex,
                event.currentIndex);
        }
    }

    loadDynamicStatusList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + 'GetDynamicStatusList';
        var params: any = {
            statusTypeId: this.statusTypeId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.statusList = response.statusList;                           
                            this.statusTypeName = response.statusTypeName;
                        }
                    }
                    this.blockUIService.stopBlockUILoader();
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    public saveStatusSequence() {
    
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + 'UpdateStatusSequence';
        this._dataService.add<any>(url, this.statusList)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();

                                
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });        
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/settings/dynamic-status/status', { statusTypeId: this.statusTypeId}]);
        
    }
}