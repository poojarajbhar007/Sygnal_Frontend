import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientAdjustmentsCreateDialogComponent } from './client-adjustments-create-dialog.component';

describe('ClientAdjustmentsCreateDialogComponent', () => {
  let component: ClientAdjustmentsCreateDialogComponent;
  let fixture: ComponentFixture<ClientAdjustmentsCreateDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientAdjustmentsCreateDialogComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientAdjustmentsCreateDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
