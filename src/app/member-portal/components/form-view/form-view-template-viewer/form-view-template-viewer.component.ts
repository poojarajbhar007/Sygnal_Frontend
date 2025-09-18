import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { FormHeaderTemplate } from '../../form-template/models/form-header-template';

@Component({
    selector: 'form-view-template-viewer',
    templateUrl: './form-view-template-viewer.component.html'
})

export class FormViewTemplateViewerComponent {

    public formHeaderAnswerId: number;
    public formHeaderTemplateId: number;

    public formHeaderTemplate: FormHeaderTemplate;


    constructor(private _dataService: DataService
        , private route: ActivatedRoute
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService) {
        this.formHeaderTemplateId = this.route.snapshot.params['formHeaderTemplateId'] === undefined ? 0 : parseInt(this.route.snapshot.params['formHeaderTemplateId']);
        this.formHeaderAnswerId = this.route.snapshot.params['formHeaderAnswerId'] === undefined ? 0 : this.route.snapshot.params['formHeaderAnswerId'];

    }

    ngOnInit() {
        this.retrieve();
    }

    retrieve() {
        this.formHeaderTemplate = new FormHeaderTemplate();
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formTemplateViewController + 'GetTemplate';
        const params = { 'formHeaderTemplateId': this.formHeaderTemplateId, 'formHeaderAnswerId': this.formHeaderAnswerId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.formHeaderTemplate = data.returnObject;
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

}