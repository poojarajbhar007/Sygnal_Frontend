import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeletedShiftsDetailsHistoryComponent } from './deleted-shifts-details-history.component';

describe('DeletedShiftsDetailsHistoryComponent', () => {
  let component: DeletedShiftsDetailsHistoryComponent;
  let fixture: ComponentFixture<DeletedShiftsDetailsHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeletedShiftsDetailsHistoryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DeletedShiftsDetailsHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
